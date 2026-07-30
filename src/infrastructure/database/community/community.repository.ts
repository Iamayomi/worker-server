import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityEntity } from "./community.entity";
import { Community } from "@/domain/community/entities/community.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class CommunityRepository extends TypeOrmBaseRepository<CommunityEntity> {
  constructor(
    @InjectRepository(CommunityEntity)
    private readonly communityRepo: Repository<CommunityEntity>,
  ) {
    super(communityRepo);
  }

  async findAllPublic(): Promise<any[]> {
    return this.communityRepo
      .createQueryBuilder("c")
      .select("c.id", "id")
      .addSelect("c.created_by", "created_by")
      .addSelect("c.name", "name")
      .addSelect("c.description", "description")
      .addSelect("c.cover_image", "cover_image")
      .addSelect("c.is_public", "is_public")
      .addSelect("c.created_at", "created_at")
      .addSelect("c.updated_at", "updated_at")
      .addSelect("COUNT(cm.id)", "member_count")
      .leftJoin("community_members", "cm", "cm.community_id = c.id")
      .where("c.is_public = :isPublic", { isPublic: true })
      .groupBy("c.id")
      .addGroupBy("c.created_by")
      .addGroupBy("c.name")
      .addGroupBy("c.description")
      .addGroupBy("c.cover_image")
      .addGroupBy("c.is_public")
      .addGroupBy("c.created_at")
      .addGroupBy("c.updated_at")
      .orderBy("c.created_at", "DESC")
      .getRawMany();
  }

  toPersistence(domain: Community): Partial<CommunityEntity> {
    const props = domain.snapshot();
    return {
      createdBy: props.created_by,
      name: props.name,
      description: props.description,
      coverImage: props.cover_image,
      isPublic: props.is_public,
    };
  }

  async save(community: Community): Promise<Community> {
    const props = community.snapshot();
    const entity = await this.communityRepo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Community not found");
    Object.assign(entity, this.toPersistence(community));
    const saved = await this.communityRepo.save(entity);
    return this.toDomain(saved);
  }

  async findByUserId(userId: string): Promise<Community | null> {
    const entity = await this.communityRepo.findOne({
      where: { createdBy: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  toDomain(entity: CommunityEntity): Community {
    return Community.fromPersistence({
      id: entity.id,
      created_by: entity.createdBy,
      name: entity.name,
      description: entity.description,
      cover_image: entity.coverImage,
      is_public: entity.isPublic,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }
}
