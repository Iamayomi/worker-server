import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityPostLikeEntity } from "./community-post-like.entity";
import { CommunityPostLike as DomainLike } from "@/domain/community/entities/community-post-like.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class CommunityPostLikeRepository extends TypeOrmBaseRepository<CommunityPostLikeEntity> {
  constructor(
    @InjectRepository(CommunityPostLikeEntity)
    private readonly repo: Repository<CommunityPostLikeEntity>,
  ) {
    super(repo);
  }

  async findByPostAndUser(
    postId: string,
    userId: string,
  ): Promise<DomainLike | null> {
    const entity = await this.repo.findOne({
      where: { post_id: postId, user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(domain: DomainLike): Promise<DomainLike> {
    const props = domain.snapshot();
    const entity = await this.create({
      post_id: props.post_id,
      user_id: props.user_id,
    });
    return this.toDomain(entity);
  }

  async removeByPostAndUser(postId: string, userId: string): Promise<boolean> {
    const result = await this.repo.delete({
      post_id: postId,
      user_id: userId,
    });
    return (result.affected || 0) > 0;
  }

  async countByPost(postId: string): Promise<number> {
    return this.repo.countBy({ post_id: postId });
  }

  toDomain(entity: CommunityPostLikeEntity): DomainLike {
    return DomainLike.fromPersistence({
      id: entity.id,
      post_id: entity.post_id,
      user_id: entity.user_id,
      created_at: entity.created_at,
    });
  }
}
