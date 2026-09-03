import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EmailTemplate } from "./email-template.entity";
import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class EmailTemplateRepository extends TypeOrmBaseRepository<EmailTemplate> {
  constructor(
    @InjectRepository(EmailTemplate)
    private readonly emailTemplateRepository: Repository<EmailTemplate>,
  ) {
    super(emailTemplateRepository);
  }

  async findByKey(key: string): Promise<EmailTemplate | null> {
    return (
      (await this.emailTemplateRepository.findOne({ where: { key } })) || null
    );
  }

  async findFiltered(filters: {
    category?: EmailTemplateCategory;
    status?: EmailTemplateStatus;
    search?: string;
  }): Promise<EmailTemplate[]> {
    const where: any = {};

    if (filters.category) {
      where.category = filters.category;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.search) {
      return this.emailTemplateRepository
        .createQueryBuilder("t")
        .where("t.name ILIKE :search OR t.key ILIKE :search", {
          search: `%${filters.search}%`,
        })
        .andWhere("t.deleted_at IS NULL")
        .orderBy("t.name", "ASC")
        .getMany();
    }

    return this.emailTemplateRepository.find({
      where,
      order: { name: "ASC" },
    });
  }

  async existsByKey(key: string, excludeId?: string): Promise<boolean> {
    const qb = this.emailTemplateRepository
      .createQueryBuilder("t")
      .where("t.key = :key", { key });

    if (excludeId) {
      qb.andWhere("t.id != :excludeId", { excludeId });
    }

    const count = await qb.getCount();
    return count > 0;
  }
}
