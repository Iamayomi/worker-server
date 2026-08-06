import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConversationParticipantEntity } from "./conversation-participant.entity";
import { TypeOrmBaseRepository } from "../base";

export interface ParticipantInput {
  userId: string;
  lastReadAt?: Date;
}

@Injectable()
export class ConversationParticipantRepository extends TypeOrmBaseRepository<ConversationParticipantEntity> {
  constructor(
    @InjectRepository(ConversationParticipantEntity)
    private readonly participantRepo: Repository<ConversationParticipantEntity>,
  ) {
    super(participantRepo);
  }

  async findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<ConversationParticipantEntity | null> {
    return this.participantRepo.findOne({
      where: { conversation_id: conversationId, user_id: userId },
    });
  }

  async findByConversation(
    conversationId: string,
  ): Promise<ConversationParticipantEntity[]> {
    return this.participantRepo.find({
      where: { conversation_id: conversationId },
    });
  }

  async listConversationIdsForUser(userId: string): Promise<string[]> {
    const rows = await this.participantRepo.find({
      where: { user_id: userId },
      select: { conversation_id: true },
    });
    return rows.map(row => row.conversation_id);
  }

  async addParticipants(
    conversationId: string,
    participants: ParticipantInput[],
  ): Promise<void> {
    if (participants.length === 0) return;
    const entities = this.participantRepo.create(
      participants.map(p => ({
        conversation_id: conversationId,
        user_id: p.userId,
        last_read_at: p.lastReadAt,
      })),
    );
    await this.participantRepo.save(entities);
  }

  async updateLastRead(
    conversationId: string,
    userId: string,
    readAt: Date,
  ): Promise<void> {
    await this.participantRepo.update(
      { conversation_id: conversationId, user_id: userId },
      { last_read_at: readAt },
    );
  }
}
