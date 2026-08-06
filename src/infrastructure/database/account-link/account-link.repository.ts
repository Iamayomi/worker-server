import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountLinkEntity } from "./account-link.entity";
import { AccountLink as DomainAccountLink } from "@/domain/safety/entities/account-link.entity";
import { DuplicateGroupData } from "@/domain/safety/interface/duplicate.interface";
import { TypeOrmBaseRepository } from "../base";
import { AccountLinkType } from "@/common";

@Injectable()
export class AccountLinkRepository extends TypeOrmBaseRepository<AccountLinkEntity> {
  constructor(
    @InjectRepository(AccountLinkEntity)
    private readonly linkRepository: Repository<AccountLinkEntity>,
  ) {
    super(linkRepository);
  }

  async findExisting(
    userId: string,
    linkType: AccountLinkType,
    linkValue: string,
  ): Promise<AccountLinkEntity | null> {
    return this.linkRepository.findOne({
      where: { user_id: userId, link_type: linkType, link_value: linkValue },
    });
  }

  /**
   * Touch the last_seen_at of a known link without violating the unique
   * (user_id, link_type, link_value) constraint.
   */
  async touchLink(
    userId: string,
    linkType: AccountLinkType,
    linkValue: string,
  ): Promise<void> {
    await this.linkRepository
      .createQueryBuilder()
      .update()
      .set({ last_seen_at: new Date() })
      .where("user_id = :userId", { userId })
      .andWhere("link_type = :linkType", { linkType })
      .andWhere("link_value = :linkValue", { linkValue })
      .execute();
  }

  async createLink(
    userId: string,
    linkType: AccountLinkType,
    linkValue: string,
  ): Promise<void> {
    const existing = await this.findExisting(userId, linkType, linkValue);
    if (existing) {
      await this.touchLink(userId, linkType, linkValue);
      return;
    }
    await this.create({
      user_id: userId,
      link_type: linkType,
      link_value: linkValue,
      first_seen_at: new Date(),
      last_seen_at: new Date(),
    });
  }

  /**
   * Re-assign all fingerprint links from a duplicate account to a primary
   * account. Colliding links (same type/value already held by the primary)
   * are dropped instead of violating the unique constraint.
   */
  async mergeLinks(
    fromUserId: string,
    toUserId: string,
  ): Promise<{ reassigned: number; dropped: number }> {
    const fromLinks = await this.linkRepository.find({
      where: { user_id: fromUserId },
    });

    let reassigned = 0;
    let dropped = 0;

    for (const link of fromLinks) {
      const collision = await this.linkRepository.findOne({
        where: {
          user_id: toUserId,
          link_type: link.link_type,
          link_value: link.link_value,
        },
      });

      if (collision) {
        await this.linkRepository.delete({ id: link.id });
        dropped += 1;
        continue;
      }

      await this.linkRepository.update(
        { id: link.id },
        { user_id: toUserId, last_seen_at: new Date() },
      );
      reassigned += 1;
    }

    return { reassigned, dropped };
  }

  /**
   * Users sharing a fingerprint value (email, phone, device, IP), grouped by
   * link value and joined with user email/status for admin review.
   */ async findDuplicateGroups(
    linkTypes: AccountLinkType[],
    page: number,
    limit: number,
  ): Promise<{ groups: DuplicateGroupData[]; total: number }> {
    const total = await this.linkRepository
      .createQueryBuilder("l")
      .select("l.link_type", "link_type")
      .addSelect("l.link_value", "link_value")
      .where("l.link_type IN (:...linkTypes)", { linkTypes })
      .groupBy("l.link_type")
      .addGroupBy("l.link_value")
      .having("COUNT(DISTINCT l.user_id) > 1")
      .getCount();

    const groupRows = await this.linkRepository
      .createQueryBuilder("l")
      .select("l.link_type", "link_type")
      .addSelect("l.link_value", "link_value")
      .where("l.link_type IN (:...linkTypes)", { linkTypes })
      .groupBy("l.link_type")
      .addGroupBy("l.link_value")
      .having("COUNT(DISTINCT l.user_id) > 1")
      .orderBy("MAX(l.last_seen_at)", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    const groups: DuplicateGroupData[] = [];
    for (const row of groupRows) {
      const users = await this.linkRepository
        .createQueryBuilder("l")
        .innerJoin("users", "u", "u.id = l.user_id")
        .select("u.id", "id")
        .addSelect("u.email", "email")
        .addSelect("u.status", "status")
        .addSelect("u.created_at", "created_at")
        .addSelect("u.last_login_at", "last_login_at")
        .where("l.link_type = :linkType", { linkType: row.link_type })
        .andWhere("l.link_value = :linkValue", { linkValue: row.link_value })
        .orderBy("u.created_at", "ASC")
        .getRawMany();

      groups.push({
        link_type: row.link_type,
        link_value: row.link_value,
        users,
      });
    }

    return { groups, total };
  }

  toDomain(entity: AccountLinkEntity): DomainAccountLink {
    return DomainAccountLink.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      link_type: entity.link_type,
      link_value: entity.link_value,
      first_seen_at: entity.first_seen_at,
      last_seen_at: entity.last_seen_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
