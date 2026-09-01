import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserBlock } from "./user-block.entity";
import { UserBlock as DomainBlock } from "@/domain/safety/entities/user-block.entity";
import { BlockData } from "@/domain/safety/interface/safety.interface";
import { TypeOrmBaseRepository } from "../base";

export interface ListBlocksFilters {
  blockerEmail?: string;
  blockedEmail?: string;
}

@Injectable()
export class UserBlockRepository extends TypeOrmBaseRepository<UserBlock> {
  constructor(
    @InjectRepository(UserBlock)
    private readonly blockRepository: Repository<UserBlock>,
  ) {
    super(blockRepository);
  }

  async findByIdDomain(id: string): Promise<DomainBlock | null> {
    const entity = await this.blockRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByBlockerAndBlocked(
    blockerId: string,
    blockedId: string,
  ): Promise<DomainBlock | null> {
    const entity = await this.blockRepository.findOne({
      where: { blocker_id: blockerId, blocked_id: blockedId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * True when either user has blocked the other (either direction).
   */
  async existsBlockBetween(userA: string, userB: string): Promise<boolean> {
    const count = await this.blockRepository
      .createQueryBuilder("b")
      .where(
        "(b.blocker_id = :userA AND b.blocked_id = :userB) OR (b.blocker_id = :userB AND b.blocked_id = :userA)",
        { userA, userB },
      )
      .getCount();
    return count > 0;
  }

  /**
   * True when `userA` is blocked (in either direction) with ANY of the given
   * other users. Batches what would otherwise be one query per other user into
   * a single query, replacing the N+1 loop in the chat send path.
   */
  async existsBlockBetweenAny(
    userA: string,
    otherUserIds: string[],
  ): Promise<boolean> {
    if (otherUserIds.length === 0) return false;
    const count = await this.blockRepository
      .createQueryBuilder("b")
      .where(
        "(b.blocker_id = :userA AND b.blocked_id IN (:...otherIds)) OR (b.blocker_id IN (:...otherIds) AND b.blocked_id = :userA)",
        { userA, otherIds: otherUserIds },
      )
      .getCount();
    return count > 0;
  }

  async createFromDomain(block: DomainBlock): Promise<DomainBlock> {
    const created = await this.create(block.snapshot());
    const entity = await this.blockRepository.save(created);
    return this.toDomain(entity);
  }

  async removeDomain(block: DomainBlock): Promise<void> {
    const props = block.snapshot();
    if (props.id) {
      await this.blockRepository.delete({ id: props.id });
    }
  }

  /**
   * Users I have blocked, joined with the blocked user's email.
   */
  async listBlockedByUser(
    blockerId: string,
    page: number,
    limit: number,
  ): Promise<{ blocks: BlockData[]; total: number }> {
    const total = await this.blockRepository.count({
      where: { blocker_id: blockerId },
    });
    const rows = await this.blockRepository
      .createQueryBuilder("b")
      .leftJoin("users", "blocked", "blocked.id = b.blocked_id")
      .select("b.id", "id")
      .addSelect("b.blocker_id", "blocker_id")
      .addSelect("b.blocked_id", "blocked_id")
      .addSelect("blocked.email", "blocked_email")
      .addSelect("b.reason", "reason")
      .addSelect("b.created_at", "created_at")
      .addSelect("b.updated_at", "updated_at")
      .where("b.blocker_id = :blockerId", { blockerId })
      .orderBy("b.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { blocks: rows as BlockData[], total };
  }

  /**
   * All blocks across the platform (admin), with both user emails.
   */
  async listAllPaginated(
    filters: ListBlocksFilters,
    page: number,
    limit: number,
  ): Promise<{ blocks: BlockData[]; total: number }> {
    const qb = this.blockRepository
      .createQueryBuilder("b")
      .leftJoin("users", "blocker", "blocker.id = b.blocker_id")
      .leftJoin("users", "blocked", "blocked.id = b.blocked_id")
      .select("b.id", "id")
      .addSelect("b.blocker_id", "blocker_id")
      .addSelect("blocker.email", "blocker_email")
      .addSelect("b.blocked_id", "blocked_id")
      .addSelect("blocked.email", "blocked_email")
      .addSelect("b.reason", "reason")
      .addSelect("b.created_at", "created_at")
      .addSelect("b.updated_at", "updated_at");

    if (filters.blockerEmail) {
      qb.andWhere("LOWER(blocker.email) = LOWER(:blockerEmail)", {
        blockerEmail: filters.blockerEmail,
      });
    }
    if (filters.blockedEmail) {
      qb.andWhere("LOWER(blocked.email) = LOWER(:blockedEmail)", {
        blockedEmail: filters.blockedEmail,
      });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("b.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { blocks: rows as BlockData[], total };
  }

  toDomain(entity: UserBlock): DomainBlock {
    return DomainBlock.fromPersistence({
      id: entity.id,
      blocker_id: entity.blocker_id,
      blocked_id: entity.blocked_id,
      reason: entity.reason,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
