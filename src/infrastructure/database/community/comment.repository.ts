import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommentEntity } from "./comment.entity";
import { Comment } from "@/domain/community/entities/comment.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class CommentRepository extends TypeOrmBaseRepository<CommentEntity> {
  constructor(
    @InjectRepository(CommentEntity)
    private readonly commentRepo: Repository<CommentEntity>,
  ) {
    super(commentRepo);
  }

  toPersistence(domain: Comment): Partial<CommentEntity> {
    const props = domain.snapshot();
    return {
      postId: props.post_id,
      authorId: props.author_id,
      content: props.content,
    };
  }

  async save(comment: Comment): Promise<Comment> {
    const props = comment.snapshot();
    const entity = await this.commentRepo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Comment not found");
    Object.assign(entity, this.toPersistence(comment));
    const saved = await this.commentRepo.save(entity);
    return this.toDomain(saved);
  }

  async findByPostId(
    postId: string,
    options?: { page?: number; limit?: number },
  ): Promise<{ items: any[]; total: number }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);
    const total = await this.commentRepo.count({ where: { postId } });
    const items = await this.commentRepo
      .createQueryBuilder("c")
      .select("c.id", "id")
      .addSelect("c.post_id", "post_id")
      .addSelect("c.author_id", "author_id")
      .addSelect("c.content", "content")
      .addSelect("c.created_at", "created_at")
      .where("c.post_id = :postId", { postId })
      .orderBy("c.created_at", "ASC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();
    return { items, total };
  }

  async countByPostId(postId: string): Promise<number> {
    return this.commentRepo.count({ where: { postId } });
  }

  toDomain(entity: CommentEntity): Comment {
    return Comment.fromPersistence({
      id: entity.id,
      post_id: entity.postId,
      author_id: entity.authorId,
      content: entity.content,
      created_at: entity.createdAt,
    });
  }
}
