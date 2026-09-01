import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TalentProfile } from "./talent-profile.entity";
import { TalentProfile as DomainTalentProfile } from "@/domain/talent-profile/entities/talent-profile.entity";
import { TypeOrmBaseRepository } from "../base";
import { ProfileVisibility } from "@/common";

@Injectable()
export class TalentProfileRepository extends TypeOrmBaseRepository<TalentProfile> {
  constructor(
    @InjectRepository(TalentProfile)
    private readonly talentProfileRepository: Repository<TalentProfile>,
  ) {
    super(talentProfileRepository);
  }

  toPersistence(domain: DomainTalentProfile): Partial<TalentProfile> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      first_name: props.first_name,
      last_name: props.last_name,
      country: props.country,
      state_of_residence: props.state_of_residence,
      gender: props.gender,
      phone: props.phone,
      professional_title: props.professional_title,
      bio: props.bio,
      years_of_experience: props.years_of_experience,
      employment_type: props.employment_type,
      work_preference: props.work_preference,
      skills: props.skills,
      resume_url: props.resume_url,
      portfolio_url: props.portfolio_url,
      linkedin_url: props.linkedin_url,
      avatar_url: props.avatar_url,
      visibility: props.visibility ?? ProfileVisibility.PUBLIC,
    };
  }

  async findByUserId(userId: string): Promise<DomainTalentProfile | null> {
    const entity = await this.talentProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUserIds(userIds: string[]): Promise<DomainTalentProfile[]> {
    if (userIds.length === 0) return [];
    const entities = await this.talentProfileRepository.find({
      where: { user_id: In(userIds) },
    });
    return entities.map(entity => this.toDomain(entity));
  }

  async findByIds(ids: string[]): Promise<TalentProfile[]> {
    if (ids.length === 0) return [];
    return this.talentProfileRepository.find({
      where: { id: In(ids) },
    });
  }

  async searchByName(
    query: string,
    limit: number,
  ): Promise<DomainTalentProfile[]> {
    const entities = await this.talentProfileRepository
      .createQueryBuilder("tp")
      .where("tp.first_name ILIKE :q", { q: `%${query}%` })
      .orWhere("tp.last_name ILIKE :q", { q: `%${query}%` })
      .andWhere("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      })
      .orderBy("tp.created_at", "DESC")
      .limit(limit)
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  async save(profile: DomainTalentProfile): Promise<DomainTalentProfile> {
    const props = profile.snapshot();
    const entity = await this.talentProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Talent profile not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.talentProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: TalentProfile): DomainTalentProfile {
    return DomainTalentProfile.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      first_name: entity.first_name,
      last_name: entity.last_name,
      country: entity.country,
      state_of_residence: entity.state_of_residence,
      gender: entity.gender,
      phone: entity.phone,
      professional_title: entity.professional_title,
      bio: entity.bio,
      years_of_experience: entity.years_of_experience,
      employment_type: entity.employment_type,
      work_preference: entity.work_preference,
      skills: entity.skills,
      resume_url: entity.resume_url,
      portfolio_url: entity.portfolio_url,
      linkedin_url: entity.linkedin_url,
      avatar_url: entity.avatar_url,
      visibility: entity.visibility,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
