import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TalentOutreach } from "./talent-outreach.entity";
import { TypeOrmBaseRepository } from "../base";

export { TalentOutreachStatus } from "./talent-outreach.entity";

@Injectable()
export class TalentOutreachRepository extends TypeOrmBaseRepository<TalentOutreach> {
  constructor(
    @InjectRepository(TalentOutreach)
    private readonly outreachRepo: Repository<TalentOutreach>,
  ) {
    super(outreachRepo);
  }

  async countByClientThisMonth(clientUserId: string): Promise<number> {
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    return this.outreachRepo
      .createQueryBuilder("o")
      .where("o.client_user_id = :clientUserId", { clientUserId })
      .andWhere("o.created_at >= :start", { start })
      .getCount();
  }

  async findByClientUserId(
    clientUserId: string,
    page = 1,
    limit = 20,
  ): Promise<{ items: TalentOutreach[]; total: number }> {
    const [items, total] = await this.outreachRepo.findAndCount({
      where: { client_user_id: clientUserId },
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: Math.min(limit, 100),
    });
    return { items, total };
  }

  async findByTalentUserId(
    talentUserId: string,
    page = 1,
    limit = 20,
  ): Promise<{ items: TalentOutreach[]; total: number }> {
    const [items, total] = await this.outreachRepo.findAndCount({
      where: { talent_user_id: talentUserId },
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: Math.min(limit, 100),
    });
    return { items, total };
  }
}
