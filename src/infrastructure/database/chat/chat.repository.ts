import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Conversation as ConversationEntity } from "./conversation.entity";
import { ConversationParticipant as ParticipantEntity } from "./conversationParticipant.entity";
import { Message as MessageEntity } from "./message.entity";
import { MessageStatus, ConversationType } from "@/common";
import {
  IConversationRepository,
  IMessageRepository,
} from "@/domain/chat/interface";
import { Conversation } from "@/domain/chat/entities/conversation.entity";
import { Message } from "@/domain/chat/entities/message.entity";
import { ConversationParticipant } from "@/domain/chat/entities/conversation-participant.entity";

@Injectable()
export class ConversationRepository implements IConversationRepository {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly repo: Repository<ConversationEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepo: Repository<ParticipantEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string): Promise<Conversation | null> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return null;
    return Conversation.fromPersistence({
      id: entity.id,
      type: entity.type,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }

  async findBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation | null> {
    const entity = await this.repo
      .createQueryBuilder("c")
      .innerJoin(
        ParticipantEntity,
        "cp1",
        "cp1.conversationId = c.id AND cp1.userId = :userId1",
        { userId1 },
      )
      .innerJoin(
        ParticipantEntity,
        "cp2",
        "cp2.conversationId = c.id AND cp2.userId = :userId2",
        { userId2 },
      )
      .where("c.type = :type", { type: ConversationType.DIRECT })
      .getOne();

    if (!entity) return null;

    return Conversation.fromPersistence({
      id: entity.id,
      type: entity.type,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }

  async createBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation> {
    return this.dataSource.transaction(async manager => {
      const convRepo = manager.getRepository(ConversationEntity);
      const partRepo = manager.getRepository(ParticipantEntity);

      const entity = convRepo.create({ type: ConversationType.DIRECT });
      const saved = await convRepo.save(entity);

      await partRepo.save([
        partRepo.create({ conversationId: saved.id, userId: userId1 }),
        partRepo.create({ conversationId: saved.id, userId: userId2 }),
      ]);

      return Conversation.fromPersistence({
        id: saved.id,
        type: saved.type,
        created_at: saved.createdAt,
        updated_at: saved.updatedAt,
      });
    });
  }

  async getOrCreateBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation> {
    const existing = await this.findBetweenUsers(userId1, userId2);
    if (existing) return existing;

    try {
      return await this.createBetweenUsers(userId1, userId2);
    } catch (error) {
      // Handle race condition: another request may have created it
      const retry = await this.findBetweenUsers(userId1, userId2);
      if (retry) return retry;
      throw error;
    }
  }

  async getConversationsForUser(userId: string): Promise<Conversation[]> {
    const entities = await this.repo
      .createQueryBuilder("c")
      .innerJoin(
        ParticipantEntity,
        "cp",
        "cp.conversationId = c.id AND cp.userId = :userId",
        { userId },
      )
      .orderBy("c.updatedAt", "DESC")
      .getMany();

    return entities.map(e =>
      Conversation.fromPersistence({
        id: e.id,
        type: e.type,
        created_at: e.createdAt,
        updated_at: e.updatedAt,
      }),
    );
  }

  async getParticipants(
    conversationId: string,
  ): Promise<ConversationParticipant[]> {
    const entities = await this.participantRepo.find({
      where: { conversationId },
    });

    return entities.map((e): ConversationParticipant =>
      ConversationParticipant.fromPersistence({
        id: e.id,
        conversationId: e.conversationId,
        userId: e.userId,
        lastReadAt: e.lastReadAt,
        created_at: e.createdAt,
      }),
    );
  }

  async isParticipant(conversationId: string, userId: string): Promise<boolean> {
    const count = await this.participantRepo.count({
      where: { conversationId, userId },
    });
    return count > 0;
  }
}

@Injectable()
export class MessageRepository implements IMessageRepository {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly repo: Repository<MessageEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepo: Repository<ParticipantEntity>,
  ) {}

  private toDomain(entity: MessageEntity): Message {
    return Message.fromPersistence({
      id: entity.id,
      conversationId: entity.conversationId,
      senderId: entity.senderId,
      content: entity.content,
      status: entity.status,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }

  async findById(id: string): Promise<Message | null> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return null;
    return this.toDomain(entity);
  }

  async createMessage(
    conversationId: string,
    senderId: string,
    content: string,
  ): Promise<Message> {
    const entity = this.repo.create({
      conversationId,
      senderId,
      content,
      status: MessageStatus.SENT,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async getMessages(
    conversationId: string,
    page: number = 1,
    limit: number = 50,
  ): Promise<{ messages: Message[]; total: number }> {
    const [entities, total] = await this.repo.findAndCount({
      where: { conversationId },
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { messages: entities.map(e => this.toDomain(e)), total };
  }

  async updateStatus(messageId: string, status: MessageStatus): Promise<void> {
    await this.repo.update(messageId, { status });
  }

  async markAsRead(conversationId: string, userId: string): Promise<number> {
    const result = await this.repo
      .createQueryBuilder()
      .update(MessageEntity)
      .set({ status: MessageStatus.READ })
      .where("conversationId = :conversationId", { conversationId })
      .andWhere("senderId != :userId", { userId })
      .andWhere("status != :status", { status: MessageStatus.READ })
      .execute();

    // Update participant's lastReadAt timestamp
    await this.participantRepo
      .createQueryBuilder()
      .update(ParticipantEntity)
      .set({ lastReadAt: () => "NOW()" })
      .where("conversationId = :conversationId", { conversationId })
      .andWhere("userId = :userId", { userId })
      .execute();

    return result.affected || 0;
  }
}
