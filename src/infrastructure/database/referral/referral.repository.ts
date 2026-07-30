import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReferralStatus } from "@/common";
import { ReferralEntity } from "./referral.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class ReferralRepository extends TypeOrmBaseRepository<ReferralEntity> {
  constructor(
    @InjectRepository(ReferralEntity)
    private readonly referralRepository: Repository<ReferralEntity>,
  ) {
    super(referralRepository);
  }

  async countByPartner(partnerId: string): Promise<number> {
    return this.referralRepository.count({ where: { partner_id: partnerId } });
  }

  async countActiveByPartner(partnerId: string): Promise<number> {
    return this.referralRepository.count({
      where: { partner_id: partnerId, status: "ACTIVE" as ReferralStatus },
    });
  }

  async sumCommissionByPartner(partnerId: string): Promise<number> {
    const result = await this.referralRepository
      .createQueryBuilder("r")
      .select("COALESCE(SUM(r.commission), 0)", "total")
      .where("r.partner_id = :partnerId", { partnerId })
      .getRawOne();
    return parseFloat(result?.total || "0");
  }
}
