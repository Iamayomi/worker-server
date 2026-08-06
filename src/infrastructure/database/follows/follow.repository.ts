import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserFollowEntity } from "./follow.entity";
import { Follow as DomainFollow } from "@/domain/follows/entities/follow.entity";
import { FollowUserData } from "@/domain/follows/interface/follows.interface";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class FollowRepository extends TypeOrmBaseRepository<UserFollowEntity> {
  constructor(
    @InjectRepository(UserFollowEntity)
    private readonly followRepository: Repository<UserFollowEntity>,
  ) {
    super(followRepository);
  }

  async findByFollowerAndFollowed(
    followerId: string,
    followedId: string,
  ): Promise<DomainFollow | null> {
    const entity = await this.followRepository.findOne({
      where: { follower_id: followerId, followed_id: followedId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async existsFollow(followerId: string, followedId: string): Promise<boolean> {
    const count = await this.followRepository.countBy({
      follower_id: followerId,
      followed_id: followedId,
    });
    return count > 0;
  }

  async countFollowers(userId: string): Promise<number> {
    return this.followRepository.countBy({ followed_id: userId });
  }

  async countFollowing(userId: string): Promise<number> {
    return this.followRepository.countBy({ follower_id: userId });
  }

  async createFromDomain(follow: DomainFollow): Promise<DomainFollow> {
    const created = await this.create(follow.snapshot());
    const entity = await this.followRepository.save(created);
    return this.toDomain(entity);
  }

  async removeDomain(follow: DomainFollow): Promise<void> {
    const props = follow.snapshot();
    if (props.id) {
      await this.followRepository.softDelete({ id: props.id });
    }
  }

  async findDisplayName(userId: string): Promise<string | null> {
    const row = await this.followRepository.manager
      .createQueryBuilder()
      .select("u.email", "email")
      .from("users", "u")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .where("u.id = :userId", { userId })
      .getRawOne();

    if (!row) return null;
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    return name || row.email || null;
  }

  async listFollowing(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ follows: FollowUserData[]; total: number }> {
    const qb = this.followRepository
      .createQueryBuilder("f")
      .innerJoin("users", "u", "u.id = f.followed_id")
      .select("f.id", "id")
      .addSelect("f.followed_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.avatar_url", "avatarUrl")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .addSelect("tp.avatar_url", "talentAvatarUrl")
      .addSelect("cp.logo_url", "logoUrl")
      .where("f.follower_id = :userId", { userId });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("f.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      follows: (rows as FollowUserData[]).map(row =>
        this.toFollowUserData(row),
      ),
      total,
    };
  }

  async listFollowers(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ follows: FollowUserData[]; total: number }> {
    const qb = this.followRepository
      .createQueryBuilder("f")
      .innerJoin("users", "u", "u.id = f.follower_id")
      .select("f.id", "id")
      .addSelect("f.follower_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.avatar_url", "avatarUrl")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .addSelect("tp.avatar_url", "talentAvatarUrl")
      .addSelect("cp.logo_url", "logoUrl")
      .where("f.followed_id = :userId", { userId });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("f.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      follows: (rows as FollowUserData[]).map(row =>
        this.toFollowUserData(row),
      ),
      total,
    };
  }

  private toFollowUserData(row: Record<string, any>): FollowUserData {
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    return {
      id: row.id,
      userId: row.userId,
      email: row.email,
      name: name || row.email,
      avatarUrl: row.companyName
        ? (row.logoUrl ?? row.avatarUrl)
        : (row.talentAvatarUrl ?? row.avatarUrl),
      accountType: row.accountType,
    };
  }

  toDomain(entity: UserFollowEntity): DomainFollow {
    return DomainFollow.fromPersistence({
      id: entity.id,
      follower_id: entity.follower_id,
      followed_id: entity.followed_id,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
