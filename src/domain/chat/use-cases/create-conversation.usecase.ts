import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountType, UserRole } from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Conversation } from "../entities/conversation.entity";
import { ConversationData } from "../interface/chat.interface";
import { ChatViewService } from "../chat-view.service";

@Injectable()
export class CreateConversationUseCase {
  private readonly logger = new StructuredLogger(
    CreateConversationUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly jobRepo: JobRepository,
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly blockRepo: UserBlockRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly viewService: ChatViewService,
  ) {}

  async execute(data: {
    userId: string;
    participantIds?: string[];
    participantEmails?: string[];
    jobId?: string;
  }): Promise<IApiResponse<ConversationData>> {
    try {
      const targetIds = new Set<string>();

      for (const id of data.participantIds ?? []) {
        if (id === data.userId) continue;
        const user = await this.userRepo.findByIdDomain(id);
        if (!user) {
          return ResponseBuilder.error(createNotFoundError("User", "id"));
        }
        targetIds.add(id);
      }

      for (const email of data.participantEmails ?? []) {
        if (email === (await this.currentUserEmail(data.userId))) continue;
        const user = await this.userRepo.findByEmail(email);
        if (!user) {
          return ResponseBuilder.error(createNotFoundError("User", "email"));
        }
        targetIds.add(user.id);
      }

      if (targetIds.size === 0) {
        return ResponseBuilder.error(
          createBadRequestError(
            "At least one participant is required to start a conversation",
          ),
        );
      }

      if (targetIds.size > 1) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only one participant per conversation is currently supported",
          ),
        );
      }

      const targetId = [...targetIds][0];

      const initiator = await this.userRepo.findByIdDomain(data.userId);
      if (!initiator) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const targetUser = await this.userRepo.findByIdDomain(targetId);
      if (!targetUser) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const initiatorIsAdmin =
        initiator.account_type === AccountType.ADMIN ||
        initiator.roles.includes(UserRole.SUPER_ADMIN) ||
        initiator.roles.includes(UserRole.ADMIN);
      const initiatorIsClient = initiator.account_type === AccountType.CLIENT;
      const initiatorIsTalent = initiator.account_type === AccountType.TALENT;
      const targetIsClient = targetUser.account_type === AccountType.CLIENT;
      const targetIsTalent = targetUser.account_type === AccountType.TALENT;

      // Conversations are private and 1:1. Admins may message anyone;
      // clients may only message talents; talents may only message clients.
      if (initiatorIsAdmin) {
        // admins can message any account type
      } else if (initiatorIsClient) {
        if (!targetIsTalent) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "You can only start a conversation with a talent",
            ),
          );
        }
      } else if (initiatorIsTalent) {
        if (!targetIsClient) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "You can only start a conversation with a client",
            ),
          );
        }
      } else {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot start conversations"),
        );
      }

      // A client may only message a talent who has applied to one of their
      // jobs. Talents may message any client without an application. Admins
      // skip this requirement (their account_type may be "client").
      if (initiatorIsClient && !initiatorIsAdmin) {
        const clientProfile = await this.clientProfileRepo.findByUserId(
          data.userId,
        );
        if (!clientProfile?.id) {
          return ResponseBuilder.error(
            createPermissionDeniedError("You cannot start this conversation"),
          );
        }
        const talentProfile =
          await this.talentProfileRepo.findByUserId(targetId);
        if (!talentProfile?.id) {
          return ResponseBuilder.error(
            createPermissionDeniedError("You cannot start this conversation"),
          );
        }
        const hasApplication =
          await this.applicationRepo.existsApplicationBetweenClientAndTalent(
            clientProfile.id,
            talentProfile.id,
          );
        if (!hasApplication) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "You can only message a talent after they have applied to your job",
            ),
          );
        }
      }

      if (await this.blockRepo.existsBlockBetween(data.userId, targetId)) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot message this user"),
        );
      }

      if (data.jobId) {
        const job = await this.jobRepo.findByIdDomain(data.jobId);
        if (!job) {
          return ResponseBuilder.error(createNotFoundError("Job", "id"));
        }
      }

      const existing = await this.conversationRepo.findBetweenUsers(
        data.userId,
        targetId,
        data.jobId,
      );
      if (existing) {
        return ResponseBuilder.success(
          await this.viewService.conversationData(existing, [
            data.userId,
            targetId,
          ]),
          "Conversation already exists",
        );
      }

      const conversation = await this.conversationRepo.createFromDomain(
        Conversation.create({
          created_by: data.userId,
          job_id: data.jobId,
        }),
      );

      await this.participantRepo.addParticipants(conversation.id, [
        { userId: data.userId, lastReadAt: new Date() },
        { userId: targetId },
      ]);

      return ResponseBuilder.success(
        await this.viewService.conversationData(conversation, [
          data.userId,
          targetId,
        ]),
        "Conversation created",
      );
    } catch (error) {
      this.logger.error("Create conversation failed", error);
      return ResponseBuilder.internalError("Failed to create conversation");
    }
  }

  private async currentUserEmail(userId: string): Promise<string> {
    const user = await this.userRepo.findByIdDomain(userId);
    return user?.email ?? "";
  }
}
