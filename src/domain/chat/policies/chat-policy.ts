import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { OnlineUserService } from "@/infrastructure/cache/online-user.service";
import { Conversation } from "../entities/conversation.entity";
import {
  ConversationData,
  ParticipantSummary,
} from "../interface/chat.interface";

/**
 * Chat policy & view service.
 *
 * - View rules for conversation data and participant summaries
 * - Honors profile visibility and online status
 */
@Injectable()
export class ChatPolicy {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly onlineUserService: OnlineUserService,
  ) {}

  async participantSummaries(userIds: string[]): Promise<ParticipantSummary[]> {
    const results = await Promise.all(
      userIds.map(async userId => {
        const user = await this.userRepo.findByIdDomain(userId);
        if (!user) return null;
        const summary: ParticipantSummary = {
          userId,
          email: user.email,
          accountType: user.account_type,
          avatarUrl: user.toJSON().avatarUrl,
        };
        const clientProfile = await this.clientProfileRepo.findByUserId(userId);
        if (clientProfile) {
          summary.name = clientProfile.company_name;
          summary.avatarUrl = clientProfile.logo_url || summary.avatarUrl;
          return summary;
        }
        const talentProfile = await this.talentProfileRepo.findByUserId(userId);
        if (talentProfile) {
          const name =
            `${talentProfile.first_name} ${talentProfile.last_name}`.trim();
          summary.name = name || user.email;
          return summary;
        }
        summary.name = user.email;
        return summary;
      }),
    );

    const summaries = results.filter(
      (summary): summary is ParticipantSummary => !!summary,
    );

    const onlineMap = await this.onlineUserService.getOnlineUsers(
      summaries.map(summary => summary.userId),
    );
    for (const summary of summaries) {
      summary.isOnline = onlineMap.get(summary.userId) ?? false;
    }

    return summaries;
  }

  async conversationData(
    conversation: Conversation,
    userIds: string[],
  ): Promise<ConversationData> {
    const [participants, jobTitle] = await Promise.all([
      this.participantSummaries(userIds),
      conversation.job_id
        ? this.jobRepo.findByIdDomain(conversation.job_id)
        : Promise.resolve(null),
    ]);

    return {
      id: conversation.id,
      jobId: conversation.job_id,
      jobTitle: jobTitle?.title,
      participants,
      status: conversation.status,
      createdBy: conversation.created_by,
      createdAt: conversation.created_at.toISOString(),
      updatedAt: conversation.updated_at.toISOString(),
    };
  }
}
