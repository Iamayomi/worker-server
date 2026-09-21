import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountType, ConversationStatus, PlanType } from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { UsageLimitService } from "@/infrastructure/cache/usage-limit.service";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Conversation } from "../entities/conversation.entity";
import { ConversationData } from "../interface/chat.interface";
import { ChatPolicy } from "../policies/chat-policy";

@Injectable()
export class CreateConversationUseCase {
  private readonly logger = new StructuredLogger(
    CreateConversationUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly jobRepo: JobRepository,
    private readonly followRepo: FollowRepository,
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly blockRepo: UserBlockRepository,
    private readonly planGuard: PlanGuardUseCase,
    private readonly usageLimitService: UsageLimitService,
    private readonly policy: ChatPolicy,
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

      if (targetId === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError(
            "You cannot start a conversation with yourself",
          ),
        );
      }

      if (await this.blockRepo.existsBlockBetween(data.userId, targetId)) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot message this user"),
        );
      }

      const [caller, target, iFollowThem, theyFollowMe] = await Promise.all([
        this.userRepo.findByIdDomain(data.userId),
        this.userRepo.findByIdDomain(targetId),
        this.followRepo.existsFollow(data.userId, targetId),
        this.followRepo.existsFollow(targetId, data.userId),
      ]);
      const isMutualFollow = iFollowThem && theyFollowMe;
      const status = isMutualFollow
        ? ConversationStatus.ACCEPTED
        : ConversationStatus.PENDING;

      // Reuse an existing conversation; a declined request can be re-sent.
      const existing = await this.conversationRepo.findBetweenUsers(
        data.userId,
        targetId,
        data.jobId,
      );
      if (existing) {
        if (existing.status === ConversationStatus.DECLINED && existing.id) {
          const denial = await this.checkColdContactAllowance(
            caller?.account_type,
            target?.account_type,
            isMutualFollow,
            data.userId,
          );
          if (denial) return denial;
          await this.conversationRepo.updateStatus(existing.id, status);
          const refreshed = await this.conversationRepo.findByIdDomain(
            existing.id,
          );
          return ResponseBuilder.success(
            await this.policy.conversationData(refreshed ?? existing, [
              data.userId,
              targetId,
            ]),
            status === ConversationStatus.ACCEPTED
              ? "Conversation started"
              : "Conversation request sent",
          );
        }
        return ResponseBuilder.success(
          await this.policy.conversationData(existing, [data.userId, targetId]),
          "Conversation already exists",
        );
      }

      if (data.jobId) {
        const job = await this.jobRepo.findByIdDomain(data.jobId);
        if (!job) {
          return ResponseBuilder.error(createNotFoundError("Job", "id"));
        }
      }

      const denial = await this.checkColdContactAllowance(
        caller?.account_type,
        target?.account_type,
        isMutualFollow,
        data.userId,
      );
      if (denial) return denial;

      const conversation = await this.conversationRepo.createFromDomain(
        Conversation.create({
          created_by: data.userId,
          job_id: data.jobId,
          status,
        }),
      );

      await this.participantRepo.addParticipants(conversation.id, [
        { userId: data.userId, lastReadAt: new Date() },
        { userId: targetId },
      ]);

      return ResponseBuilder.success(
        await this.policy.conversationData(conversation, [
          data.userId,
          targetId,
        ]),
        status === ConversationStatus.ACCEPTED
          ? "Conversation started"
          : "Conversation request sent",
      );
    } catch (error) {
      this.logger.error("Create conversation failed", error);
      return ResponseBuilder.internalError("Failed to create conversation");
    }
  }

  private async checkColdContactAllowance(
    callerAccountType: AccountType | undefined,
    targetAccountType: AccountType | undefined,
    isMutualFollow: boolean,
    userId: string,
  ): Promise<IApiResponse<ConversationData> | null> {
    if (isMutualFollow) return null;
    if (callerAccountType !== AccountType.CLIENT) return null;
    if (targetAccountType !== AccountType.TALENT) return null;

    const requiredMessage = await this.planGuard.requirePlan(
      userId,
      PlanType.PRO,
      "Messaging talent directly",
    );
    if (requiredMessage) {
      return ResponseBuilder.error(
        createPermissionDeniedError(requiredMessage),
      );
    }

    const entitlement = await this.planGuard.getEntitlement(userId);
    const usage = await this.usageLimitService.checkMonthlyLimit(
      userId,
      "talent-outreach",
      entitlement.limits.maxMonthlyOutreach,
    );
    if (!usage.allowed) {
      return ResponseBuilder.error(
        createBadRequestError(
          `You have reached the monthly limit of ${entitlement.limits.maxMonthlyOutreach} outreach messages on the ${entitlement.effectivePlan} plan.`,
        ),
      );
    }
    return null;
  }

  private async currentUserEmail(userId: string): Promise<string> {
    const user = await this.userRepo.findByIdDomain(userId);
    return user?.email ?? "";
  }
}
