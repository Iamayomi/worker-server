/**
 * =====================================================================================================
 * CONVERSATION REPOSITORY - DATA ACCESS LAYER FOR CONVERSATIONS
 * =====================================================================================================
 *
 * @fileoverview Repository for Conversation entity with conversation-specific operations
 * @author Worker Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with conversation-specific queries for chat management,
 * participant handling, and conversation lookups.
 *
 * FEATURES:
 * - Direct conversation creation between users
 * - Participant management
 * - Conversation lookups by user
 * - Participant existence checks
 *
 * =====================================================================================================
 */

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Conversation as ConversationEntity } from "./conversation.entity";
import { ConversationParticipant as ParticipantEntity } from "./conversationParticipant.entity";
import { Conversation } from "@/domain/chat/entities/conversation.entity";
import { Message } from "@/domain/chat/entities/message.entity";
import { ConversationParticipant } from "@/domain/chat/entities/conversation-participant.entity";
import { ConversationType, MessageStatus } from "@/common";
import { TypeOrmBaseRepository } from "../base";
import { Message as MessageEntity } from "./message.entity";

@Injectable()
export class ConversationRepository extends TypeOrmBaseRepository<ConversationEntity> {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepository: Repository<ConversationEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepository: Repository<ParticipantEntity>,
    private readonly dataSource: DataSource,
  ) {
    super(conversationRepository);
  }

  async findById(id: string): Promise<Conversation | null> {
    const entity = await this.conversationRepository.findOne({ where: { id } });
    if (!entity) return null;
    return Conversation.fromPersistence({
      id: entity.id,
      type: entity.type,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }

  /**
   * Find conversation between two users
   */
  async findBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation | null> {
    const entity = await this.conversationRepository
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

  /**
   * Create conversation between two users
   */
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

  /**
   * Get or create conversation between two users
   */
  async getOrCreateBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation> {
    const existing = await this.findBetweenUsers(userId1, userId2);
    if (existing) return existing;

    try {
      return await this.createBetweenUsers(userId1, userId2);
    } catch (error) {
      const retry = await this.findBetweenUsers(userId1, userId2);
      if (retry) return retry;
      throw error;
    }
  }

  /**
   * Get all conversations for a user
   */
  async getConversationsForUser(userId: string): Promise<Conversation[]> {
    const entities = await this.conversationRepository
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

  /**
   * Get participants for a conversation
   */
  async getParticipants(
    conversationId: string,
  ): Promise<ConversationParticipant[]> {
    const entities = await this.participantRepository.find({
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

  /**
   * Check if user is a participant in a conversation
   */
  async isParticipant(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    const count = await this.participantRepository.count({
      where: { conversationId, userId },
    });
    return count > 0;
  }

  /**
   * Get conversation count for a user
   */
  async getConversationCount(userId: string): Promise<number> {
    return await this.conversationRepository
      .createQueryBuilder("c")
      .innerJoin(
        ParticipantEntity,
        "cp",
        "cp.conversationId = c.id AND cp.userId = :userId",
        { userId },
      )
      .getCount();
  }
}

/**
 * =====================================================================================================
 * MESSAGE REPOSITORY - DATA ACCESS LAYER FOR MESSAGES
 * =====================================================================================================
 *
 * @fileoverview Repository for Message entity with message-specific operations
 * @author Worker Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with message-specific queries for messaging,
 * status tracking, and read receipts.
 *
 * FEATURES:
 * - Message creation
 * - Paginated message retrieval
 * - Status updates
 * - Read receipt management
 *
 * =====================================================================================================
 */

@Injectable()
export class MessageRepository extends TypeOrmBaseRepository<MessageEntity> {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly messageRepository: Repository<MessageEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepository: Repository<ParticipantEntity>,
  ) {
    super(messageRepository);
  }

  /**
   * Convert persistence entity to domain entity
   */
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

  /**
   * Find message by ID and return domain entity
   */
  async findByIdDomain(id: string): Promise<Message | null> {
    const entity = await this.messageRepository.findOne({ where: { id } });
    if (!entity) return null;
    return this.toDomain(entity);
  }

  /**
   * Create a new message
   */
  async createMessage(
    conversationId: string,
    senderId: string,
    content: string,
  ): Promise<Message> {
    const entity = this.messageRepository.create({
      conversationId,
      senderId,
      content,
      status: MessageStatus.SENT,
    });
    const saved = await this.messageRepository.save(entity);
    return this.toDomain(saved);
  }

  /**
   * Get messages for a conversation with pagination
   */
  async getMessages(
    conversationId: string,
    page: number = 1,
    limit: number = 50,
  ): Promise<{ messages: Message[]; total: number }> {
    const [entities, total] = await this.messageRepository.findAndCount({
      where: { conversationId },
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { messages: entities.map(e => this.toDomain(e)), total };
  }

  /**
   * Update message status
   */
  async updateStatus(
    messageId: string,
    status: MessageStatus,
  ): Promise<void> {
    await this.messageRepository.update(messageId, { status });
  }

  /**
   * Mark messages as read for a user in a conversation
   */
  async markAsRead(
    conversationId: string,
    userId: string,
  ): Promise<number> {
    const result = await this.messageRepository
      .createQueryBuilder()
      .update(MessageEntity)
      .set({ status: MessageStatus.READ })
      .where("conversationId = :conversationId", { conversationId })
      .andWhere("senderId != :userId", { userId })
      .andWhere("status != :status", { status: MessageStatus.READ })
      .execute();

    await this.participantRepository
      .createQueryBuilder()
      .update(ParticipantEntity)
      .set({ lastReadAt: () => "NOW()" })
      .where("conversationId = :conversationId", { conversationId })
      .andWhere("userId = :userId", { userId })
      .execute();

    return result.affected || 0;
  }

  /**
   * Get message count for a conversation
   */
  async getMessageCount(conversationId: string): Promise<number> {
    return await this.messageRepository.count({
      where: { conversationId },
    });
  }

  /**
   * Get unread message count for a user in a conversation
   */
  async getUnreadCount(
    conversationId: string,
    userId: string,
  ): Promise<number> {
    return await this.messageRepository
      .createQueryBuilder("m")
      .where("m.conversationId = :conversationId", { conversationId })
      .andWhere("m.senderId != :userId", { userId })
      .andWhere("m.status != :status", { status: MessageStatus.READ })
      .getCount();
  }

  /**
   * Find messages by sender
   */
  async findBySender(senderId: string): Promise<Message[]> {
    const entities = await this.messageRepository.find({
      where: { senderId },
      order: { createdAt: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }
}
