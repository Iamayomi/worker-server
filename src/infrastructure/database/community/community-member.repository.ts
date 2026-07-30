import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityMemberEntity } from "./community-member.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class CommunityMemberRepository extends TypeOrmBaseRepository<CommunityMemberEntity> {
  constructor(
    @InjectRepository(CommunityMemberEntity)
    private readonly memberRepo: Repository<CommunityMemberEntity>,
  ) {
    super(memberRepo);
  }

  async findByCommunityId(
    communityId: string,
  ): Promise<CommunityMemberEntity[]> {
    return this.memberRepo.find({ where: { communityId } });
  }

  async findByUserIdAndCommunityId(
    userId: string,
    communityId: string,
  ): Promise<CommunityMemberEntity | null> {
    return this.memberRepo.findOne({ where: { communityId, userId } }) || null;
  }

  async findCommunityIdsByUserId(userId: string): Promise<string[]> {
    const memberships = await this.memberRepo.find({
      where: { userId },
      select: { communityId: true },
    });
    return memberships.map(m => m.communityId);
  }

  async countByCommunityId(communityId: string): Promise<number> {
    return this.memberRepo.count({ where: { communityId } });
  }
}
