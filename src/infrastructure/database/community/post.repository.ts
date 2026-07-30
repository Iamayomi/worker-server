import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PostEntity } from "./post.entity";
import { Post } from "@/domain/community/entities/post.entity";
import { TypeOrmBaseRepository } from "../base";
import { PostProps } from "@/domain/community/interfaces/community.interface";

@Injectable()
export class PostRepository extends TypeOrmBaseRepository<PostEntity> {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepo: Repository<PostEntity>,
  ) {
    super(postRepo);
  }

  toPersistence(domain: Post): Partial<PostEntity> {
    const props = domain.snapshot();
    return {
      communityId: props.community_id,
      authorId: props.author_id,
      title: props.title,
      content: props.content,
      mediaUrls: props.media_urls,
    };
  }

  async save(post: Post): Promise<Post> {
    const props = post.snapshot();
    const entity = await this.postRepo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Post not found");
    Object.assign(entity, this.toPersistence(post));
    const saved = await this.postRepo.save(entity);
    return this.toDomain(saved);
  }

  async findByCommunityId(
    communityId: string,
    options?: { page?: number; limit?: number },
  ): Promise<{ items: PostProps[]; total: number }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);
    const total = await this.postRepo.count({ where: { communityId } });
    const items = await this.findWithCommentCounts(
      { communityId },
      page,
      limit,
    );
    return { items, total };
  }

  async findByCommunityIds(
    communityIds: string[],
    options?: { page?: number; limit?: number },
  ): Promise<{ items: PostProps[]; total: number }> {
    if (communityIds.length === 0) return { items: [], total: 0 };
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);

    const items = await this.postRepo
      .createQueryBuilder("post")
      .select("post.id", "id")
      .addSelect("post.community_id", "community_id")
      .addSelect("post.author_id", "author_id")
      .addSelect("post.title", "title")
      .addSelect("post.content", "content")
      .addSelect("post.media_urls", "media_urls")
      .addSelect("post.created_at", "created_at")
      .addSelect("post.updated_at", "updated_at")
      .addSelect("COUNT(comment.id)", "comment_count")
      .leftJoin("comment", "comment", "comment.post_id = post.id")
      .where("post.community_id IN (:...ids)", { ids: communityIds })
      .groupBy("post.id")
      .addGroupBy("post.community_id")
      .addGroupBy("post.author_id")
      .addGroupBy("post.title")
      .addGroupBy("post.content")
      .addGroupBy("post.media_urls")
      .addGroupBy("post.created_at")
      .addGroupBy("post.updated_at")
      .orderBy("post.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    const total = await this.postRepo
      .createQueryBuilder("post")
      .where("post.community_id IN (:...ids)", { ids: communityIds })
      .getCount();

    return { items, total };
  }

  private async findWithCommentCounts(
    where: { communityId: string },
    page: number,
    limit: number,
  ): Promise<PostProps[]> {
    return this.postRepo
      .createQueryBuilder("post")
      .select("post.id", "id")
      .addSelect("post.community_id", "community_id")
      .addSelect("post.author_id", "author_id")
      .addSelect("post.title", "title")
      .addSelect("post.content", "content")
      .addSelect("post.media_urls", "media_urls")
      .addSelect("post.created_at", "created_at")
      .addSelect("post.updated_at", "updated_at")
      .addSelect("COUNT(comment.id)", "comment_count")
      .leftJoin("comment", "comment", "comment.post_id = post.id")
      .where("post.community_id = :communityId", {
        communityId: where.communityId,
      })
      .groupBy("post.id")
      .addGroupBy("post.community_id")
      .addGroupBy("post.author_id")
      .addGroupBy("post.title")
      .addGroupBy("post.content")
      .addGroupBy("post.media_urls")
      .addGroupBy("post.created_at")
      .addGroupBy("post.updated_at")
      .orderBy("post.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();
  }

  toDomain(entity: PostEntity): Post {
    return Post.fromPersistence({
      id: entity.id,
      community_id: entity.communityId,
      author_id: entity.authorId,
      title: entity.title,
      content: entity.content,
      media_urls: entity.mediaUrls,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }
}
