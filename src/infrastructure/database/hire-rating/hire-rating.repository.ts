import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { HireRatingEntity } from "./hire-rating.entity";
import { HireRating as DomainHireRating } from "@/domain/analytics/entities/hire-rating.entity";
import { TypeOrmBaseRepository } from "../base";

export interface ClientRatingStats {
  average: number | null;
  count: number;
}

@Injectable()
export class HireRatingRepository extends TypeOrmBaseRepository<HireRatingEntity> {
  constructor(
    @InjectRepository(HireRatingEntity)
    private readonly ratingRepo: Repository<HireRatingEntity>,
  ) {
    super(ratingRepo);
  }

  async createFromDomain(rating: DomainHireRating): Promise<DomainHireRating> {
    const props = rating.snapshot();
    const created = await this.create({
      application_id: props.application_id,
      job_id: props.job_id,
      talent_profile_id: props.talent_profile_id,
      client_profile_id: props.client_profile_id,
      rating: props.rating,
      review: props.review ?? null,
    });
    return this.toDomain(created);
  }

  async findByApplication(
    applicationId: string,
  ): Promise<DomainHireRating | null> {
    const entity = await this.ratingRepo.findOne({
      where: { application_id: applicationId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async statsForClient(clientProfileId: string): Promise<ClientRatingStats> {
    const row = await this.ratingRepo
      .createQueryBuilder("r")
      .select("AVG(r.rating)", "average")
      .addSelect("COUNT(*)::int", "count")
      .where("r.client_profile_id = :clientProfileId", { clientProfileId })
      .getRawOne<{ average: string | null; count: string }>();

    return {
      average:
        row?.average !== null && row?.average !== undefined
          ? Number(Number(row.average).toFixed(2))
          : null,
      count: Number(row?.count ?? 0),
    };
  }

  toDomain(entity: HireRatingEntity): DomainHireRating {
    return DomainHireRating.fromPersistence({
      id: entity.id,
      application_id: entity.application_id,
      job_id: entity.job_id,
      talent_profile_id: entity.talent_profile_id,
      client_profile_id: entity.client_profile_id,
      rating: entity.rating,
      review: entity.review,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
