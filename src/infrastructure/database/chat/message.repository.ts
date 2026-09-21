import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Message } from "./message.entity";
import { TypeOrmBaseRepository } from "../base";
import { Message as DomainMessage } from "@/domain/chat/entities/message.entity";
import { MessageData } from "@/domain/chat/interface/chat.interface";
import { Collections } from "@/common";

@Injectable()
export class MessageRepository extends TypeOrmBaseRepository<Message> {
  constructor(
    @InjectRepository(Message)
    private readonly msgRepo: Repository<Message>,
  ) {
    super(msgRepo);
  }

  async createFromDomain(domain: DomainMessage): Promise<DomainMessage> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async listByConversation(
    conversationId: string,
    options: { beforeId?: string; limit: number },
  ): Promise<{ items: MessageData[]; hasMore: boolean; nextCursor?: string }> {
    const { beforeId, limit } = options;

    const qb = this.msgRepo
      .createQueryBuilder("m")
      .innerJoin(Collections.USERS, "su", "su.id = m.sender_id")
      .leftJoin(
        Collections.CLIENT_PROFILES,
        "sc",
        "sc.user_id = su.id AND sc.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.TALENT_PROFILES,
        "st",
        "st.user_id = su.id AND st.deleted_at IS NULL",
      )
      .where("m.conversation_id = :conversationId", { conversationId })
      .andWhere("m.deleted_at IS NULL")
      .select([
        'm.id AS "id"',
        'm.conversation_id AS "conversationId"',
        'm.sender_id AS "senderId"',
        'm.body AS "body"',
        'm.attachment_url AS "attachmentUrl"',
        'm.attachment_name AS "attachmentName"',
        'm.attachment_size AS "attachmentSize"',
        'm.attachment_type AS "attachmentType"',
        'm.created_at AS "createdAt"',
        "COALESCE(NULLIF(sc.company_name, ''), NULLIF(st.first_name || ' ' || st.last_name, ' '), su.email) AS \"senderName\"",
      ])
      .orderBy("m.created_at", "DESC");

    if (beforeId) {
      qb.andWhere(
        "m.created_at < (SELECT created_at FROM messages WHERE id = :beforeId)",
        { beforeId },
      );
    }

    const rows = await qb.limit(limit + 1).getRawMany<MessageData>();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;

    const items = pageRows.reverse().map(row => ({
      ...row,
      attachmentSize:
        row.attachmentSize == null ? undefined : Number(row.attachmentSize),
    }));

    return {
      items,
      hasMore,
      nextCursor:
        hasMore && pageRows.length > 0
          ? String(pageRows[pageRows.length - 1].id)
          : undefined,
    };
  }

  async findByIdWithSender(id: string): Promise<MessageData | null> {
    const row = await this.msgRepo
      .createQueryBuilder("m")
      .innerJoin(Collections.USERS, "su", "su.id = m.sender_id")
      .leftJoin(
        Collections.CLIENT_PROFILES,
        "sc",
        "sc.user_id = su.id AND sc.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.TALENT_PROFILES,
        "st",
        "st.user_id = su.id AND st.deleted_at IS NULL",
      )
      .where("m.id = :id", { id })
      .select([
        'm.id AS "id"',
        'm.conversation_id AS "conversationId"',
        'm.sender_id AS "senderId"',
        'm.body AS "body"',
        'm.attachment_url AS "attachmentUrl"',
        'm.attachment_name AS "attachmentName"',
        'm.attachment_size AS "attachmentSize"',
        'm.attachment_type AS "attachmentType"',
        'm.created_at AS "createdAt"',
        "COALESCE(NULLIF(sc.company_name, ''), NULLIF(st.first_name || ' ' || st.last_name, ' '), su.email) AS \"senderName\"",
        "su.email AS \"senderEmail\"",
      ])
      .getRawOne<MessageData>();

    if (!row) return null;
    return {
      ...row,
      attachmentSize:
        row.attachmentSize == null ? undefined : Number(row.attachmentSize),
    };
  }

  toPersistence(domain: DomainMessage): Partial<Message> {
    const props = domain.snapshot();
    return {
      conversation_id: props.conversation_id,
      sender_id: props.sender_id,
      body: props.body,
      attachment_url: props.attachment_url ?? null,
      attachment_name: props.attachment_name ?? null,
      attachment_size: props.attachment_size ?? null,
      attachment_type: props.attachment_type ?? null,
    };
  }

  toDomain(entity: Message): DomainMessage {
    return DomainMessage.fromPersistence({
      id: entity.id,
      conversation_id: entity.conversation_id,
      sender_id: entity.sender_id,
      body: entity.body,
      attachment_url: entity.attachment_url ?? null,
      attachment_name: entity.attachment_name ?? null,
      attachment_size: entity.attachment_size ?? null,
      attachment_type: entity.attachment_type ?? null,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
