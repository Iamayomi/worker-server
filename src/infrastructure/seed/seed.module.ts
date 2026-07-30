import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../database/user/user.entity";
import { TalentEntity } from "../database/talent/talent.entity";
import { ClientEntity } from "../database/client/client.entity";
import { JobEntity } from "../database/jobs/job.entity";
import { CommunityEntity } from "../database/community/community.entity";
import { CommunityMemberEntity } from "../database/community/community-member.entity";
import { PostEntity } from "../database/community/post.entity";
import { CommentEntity } from "../database/community/comment.entity";
import { SeedService } from "./seed.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      TalentEntity,
      ClientEntity,
      JobEntity,
      CommunityEntity,
      CommunityMemberEntity,
      PostEntity,
      CommentEntity,
    ]),
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
