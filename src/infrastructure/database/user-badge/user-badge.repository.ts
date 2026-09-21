import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserBadge as UserBadgeEntity } from "./user-badge.entity";
import { UserBadge as DomainUserBadge } from "@/domain/user-badge/entities/user-badge.entity";
import type { UserBadgeProps } from "@/domain/user-badge/interface/badge.interface";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class UserBadgeRepository extends TypeOrmBaseRepository<UserBadgeEntity> {
  constructor(
    @InjectRepository(UserBadgeEntity)
    private readonly badgeRepository: Repository<UserBadgeEntity>,
  ) {
    super(badgeRepository);
  }

  async findByUserId(userId: string): Promise<DomainUserBadge | null> {
    const entity = await this.badgeRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByTxRef(txRef: string): Promise<DomainUserBadge | null> {
    const entity = await this.badgeRepository.findOne({
      where: { tx_ref: txRef },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createDomain(props: UserBadgeProps): Promise<DomainUserBadge> {
    const entity = this.badgeRepository.create({
      user_id: props.user_id,
      tier: props.tier,
      status: props.status,
      tx_ref: props.tx_ref ?? null,
      purchased_at: props.purchased_at ?? null,
      expires_at: props.expires_at ?? null,
    });
    const saved = await this.badgeRepository.save(entity);
    return this.toDomain(saved);
  }

  async updateFromPersistence(
    id: string,
    domain: DomainUserBadge,
  ): Promise<DomainUserBadge> {
    await this.badgeRepository.update(id, this.toPersistence(domain));
    const entity = await this.badgeRepository.findOne({ where: { id } });
    if (!entity) throw new Error("UserBadge not found after update");
    return this.toDomain(entity);
  }

  toDomain(entity: UserBadgeEntity): DomainUserBadge {
    return DomainUserBadge.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      tier: entity.tier,
      status: entity.status,
      tx_ref: entity.tx_ref,
      purchased_at: entity.purchased_at,
      expires_at: entity.expires_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  toPersistence(domain: DomainUserBadge): Partial<UserBadgeEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      tier: props.tier,
      status: props.status,
      tx_ref: props.tx_ref ?? null,
      purchased_at: props.purchased_at ?? null,
      expires_at: props.expires_at ?? null,
    };
  }
}
