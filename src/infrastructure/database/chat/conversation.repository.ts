import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Conversation } from "./conversation.entity";
import { TypeOrmBaseRepository } from "../base";
import { Conversation as DomainConversation } from "@/domain/chat/entities/conversation.entity";
import { Collections, ConversationStatus } from "@/common";

export interface ConversationListRow {
  conversationId: string;
  jobId: string | null;
  jobTitle: string | null;
  status: ConversationStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  participantId: string;
  participantEmail: string;
  participantAccountType: string;
  participantName: string;
  participantAvatarUrl: string | null;
  unreadCount: number;
}

@Injectable()
export class ConversationRepository extends TypeOrmBaseRepository<Conversation> {
  constructor(
    @InjectRepository(Conversation)
    private readonly convRepo: Repository<Conversation>,
  ) {
    super(convRepo);
  }

  async findByIdDomain(id: string): Promise<DomainConversation | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(
    domain: DomainConversation,
  ): Promise<DomainConversation> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async updateLastMessage(
    id: string,
    preview: string,
    lastMessageAt: Date,
  ): Promise<void> {
    await this.convRepo.update(
      { id },
      {
        last_message_at: lastMessageAt,
        last_message_preview: preview,
      },
    );
  }

  async updateStatus(id: string, status: ConversationStatus): Promise<void> {
    await this.convRepo.update({ id }, { status });
  }

  async findBetweenUsers(
    userA: string,
    userB: string,
    jobId?: string,
  ): Promise<DomainConversation | null> {
    const qb = this.convRepo
      .createQueryBuilder("c")
      .innerJoin(
        Collections.CONVERSATION_PARTICIPANTS,
        "a",
        "a.conversation_id = c.id AND a.user_id = :userA AND a.deleted_at IS NULL",
      )
      .innerJoin(
        Collections.CONVERSATION_PARTICIPANTS,
        "b",
        "b.conversation_id = c.id AND b.user_id = :userB AND b.deleted_at IS NULL",
      )
      .where("c.deleted_at IS NULL")
      .setParameters({ userA, userB });

    if (jobId) {
      qb.andWhere("c.job_id = :jobId", { jobId });
    } else {
      qb.andWhere("c.job_id IS NULL");
    }

    const entity = await qb.getOne();
    return entity ? this.toDomain(entity) : null;
  }

  async listForUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: ConversationListRow[]; total: number }> {
    const qb = this.convRepo
      .createQueryBuilder("c")
      .innerJoin(
        Collections.CONVERSATION_PARTICIPANTS,
        "me",
        "me.conversation_id = c.id AND me.user_id = :userId AND me.deleted_at IS NULL",
      )
      .innerJoin(
        Collections.CONVERSATION_PARTICIPANTS,
        "other",
        "other.conversation_id = c.id AND other.user_id <> me.user_id AND other.deleted_at IS NULL",
      )
      .innerJoin(Collections.USERS, "ou", "ou.id = other.user_id")
      .leftJoin(
        Collections.CLIENT_PROFILES,
        "oc",
        "oc.user_id = ou.id AND oc.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.TALENT_PROFILES,
        "ot",
        "ot.user_id = ou.id AND ot.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.JOBS,
        "j",
        "j.id = c.job_id AND j.deleted_at IS NULL",
      )
      .where("c.deleted_at IS NULL")
      .select([
        'c.id AS "conversationId"',
        'c.job_id AS "jobId"',
        'c.status AS "status"',
        'c.created_by AS "createdBy"',
        'c.created_at AS "createdAt"',
        'c.updated_at AS "updatedAt"',
        'c.last_message_at AS "lastMessageAt"',
        'c.last_message_preview AS "lastMessagePreview"',
        'j.title AS "jobTitle"',
        'ou.id AS "participantId"',
        'ou.email AS "participantEmail"',
        'ou.account_type AS "participantAccountType"',
        "COALESCE(NULLIF(oc.company_name, ''), NULLIF(ot.first_name || ' ' || ot.last_name, ' '), ou.email) AS \"participantName\"",
        "COALESCE(NULLIF(oc.logo_url, ''), NULLIF(ou.avatar_url, '')) AS \"participantAvatarUrl\"",
        `(
          SELECT COUNT(*)::int
          FROM messages m2
          WHERE m2.conversation_id = c.id
            AND m2.sender_id <> me.user_id
            AND m2.deleted_at IS NULL
            AND (me.last_read_at IS NULL OR m2.created_at > me.last_read_at)
        ) AS "unreadCount"`,
      ])
      .setParameters({ userId })
      .orderBy("COALESCE(c.last_message_at, c.created_at)", "DESC");

    const total = await qb.clone().getCount();
    const rows = await qb
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany<ConversationListRow>();

    return {
      items: rows.map(row => ({
        ...row,
        unreadCount: Number(row.unreadCount ?? 0),
      })),
      total,
    };
  }

  async getUnreadCountForUser(userId: string): Promise<number> {
    const row = await this.convRepo
      .createQueryBuilder("c")
      .select("COUNT(*)::int", "total")
      .innerJoin(
        Collections.MESSAGES,
        "m",
        "m.conversation_id = c.id AND m.deleted_at IS NULL",
      )
      .innerJoin(
        Collections.CONVERSATION_PARTICIPANTS,
        "p",
        "p.conversation_id = c.id AND p.user_id = :userId AND p.deleted_at IS NULL",
      )
      .where("c.deleted_at IS NULL")
      .andWhere("m.sender_id <> :userId")
      .andWhere("(p.last_read_at IS NULL OR m.created_at > p.last_read_at)")
      .setParameters({ userId })
      .getRawOne<{ total: number }>();

    return Number(row?.total ?? 0);
  }

  toPersistence(domain: DomainConversation): Partial<Conversation> {
    const props = domain.snapshot();
    return {
      job_id: props.job_id,
      created_by: props.created_by,
      status: props.status,
      last_message_at: props.last_message_at,
      last_message_preview: props.last_message_preview,
    };
  }

  toDomain(entity: Conversation): DomainConversation {
    return DomainConversation.fromPersistence({
      id: entity.id,
      job_id: entity.job_id,
      created_by: entity.created_by,
      status: entity.status,
      last_message_at: entity.last_message_at,
      last_message_preview: entity.last_message_preview,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
