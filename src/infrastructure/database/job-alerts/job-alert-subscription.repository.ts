import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JobAlertSubscription } from "./job-alert-subscription.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class JobAlertSubscriptionRepository extends TypeOrmBaseRepository<JobAlertSubscription> {
  constructor(
    @InjectRepository(JobAlertSubscription)
    private readonly subscriptionRepo: Repository<JobAlertSubscription>,
  ) {
    super(subscriptionRepo);
  }

  async findByEmail(email: string): Promise<JobAlertSubscription | null> {
    return this.subscriptionRepo.findOne({
      where: { email: email.toLowerCase() },
    });
  }

  async findActiveEmails(): Promise<string[]> {
    const rows = await this.subscriptionRepo.find({
      where: { active: true },
      select: { email: true },
      order: { created_at: "ASC" },
    });
    return rows.map(row => row.email);
  }

  async deactivateByEmail(email: string): Promise<boolean> {
    const normalized = email.toLowerCase().trim();
    if (!normalized) return false;

    const result = await this.subscriptionRepo
      .createQueryBuilder()
      .update()
      .set({ active: false })
      .where("LOWER(email) = :email", { email: normalized })
      .andWhere("active = :active", { active: true })
      .execute();

    return (result.affected ?? 0) > 0;
  }
}
