import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationViewService } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ListApplicationsData,
  ApplicationData,
} from "../interface/application.interface";
import { ApplicationStatus } from "@/common";

@Injectable()
export class ListApplicationsUseCase {
  private readonly logger = new StructuredLogger(ListApplicationsUseCase.name);

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly viewService: ApplicationViewService,
  ) {}

  async execute(data: {
    userId: string;
    jobId?: string;
    status?: ApplicationStatus;
    page?: number;
    limit?: number;
  }): Promise<IApiResponse<ListApplicationsData>> {
    try {
      const page = data.page ?? 1;
      const limit = data.limit ?? 20;

      const [talentProfile, clientProfile] = await Promise.all([
        this.talentProfileRepo.findByUserId(data.userId),
        this.clientProfileRepo.findByUserId(data.userId),
      ]);

      let viewer: "talent" | "client" | null = null;
      let talentProfileId: string | undefined;
      let resolvedJobId: string | undefined;

      if (data.jobId) {
        const job = await this.jobRepo.findByIdDomain(data.jobId);
        if (!job) {
          return ResponseBuilder.error(createNotFoundError("Job", "id"));
        }
        if (clientProfile && job.clientId === clientProfile.id) {
          viewer = "client";
          resolvedJobId = data.jobId;
        } else {
          return ResponseBuilder.error(
            createPermissionDeniedError("Applications for this job"),
          );
        }
      } else if (talentProfile) {
        viewer = "talent";
        talentProfileId = talentProfile.id;
      } else {
        return ResponseBuilder.error(
          createPermissionDeniedError("Job applications"),
        );
      }

      const { items, total } = await this.applicationRepo.search({
        jobId: resolvedJobId,
        talentProfileId,
        status: data.status,
        page,
        limit,
      });

      const events = await this.applicationRepo.findEventsByApplicationIds(
        items.map(entity => entity.id),
      );
      const eventsByApplication = new Map<string, typeof events>();
      for (const event of events) {
        const current = eventsByApplication.get(event.application_id) ?? [];
        current.push(event);
        eventsByApplication.set(event.application_id, current);
      }

      const applications: ApplicationData[] = await Promise.all(
        items.map(entity => {
          const app = this.applicationRepo.toDomain(entity);
          const appEvents = eventsByApplication.get(app.id) ?? [];
          return viewer === "client"
            ? this.viewService.forClient(app, appEvents)
            : this.viewService.forTalent(app, appEvents);
        }),
      );

      return ResponseBuilder.success({
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      this.logger.error("List applications failed", error);
      return ResponseBuilder.internalError("Failed to list applications");
    }
  }
}
