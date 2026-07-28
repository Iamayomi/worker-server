import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TalentProfileEntity } from "./talent-profile.entity";
import { TalentProfile } from "@/domain/talent-profile/entities/talent-profile.entity";
import { TypeOrmBaseRepository } from "../base";
import { EmploymentType, WorkPreference } from "@/common";

@Injectable()
export class TalentProfileRepository extends TypeOrmBaseRepository<TalentProfileEntity> {
  constructor(
    @InjectRepository(TalentProfileEntity)
    private readonly talentProfileRepository: Repository<TalentProfileEntity>,
  ) {
    super(talentProfileRepository);
  }

  async findByUserId(userId: string): Promise<TalentProfile | null> {
    const entity = await this.talentProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<TalentProfile | null> {
    const entity = await this.talentProfileRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async save(profile: TalentProfile): Promise<TalentProfile> {
    const props = profile.snapshot();
    const entity = await this.talentProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("TalentProfile not found");
    Object.assign(entity, {
      first_name: props.first_name,
      last_name: props.last_name,
      country: props.country,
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
    });
    const saved = await this.talentProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: TalentProfileEntity): TalentProfile {
    return TalentProfile.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      first_name: entity.first_name,
      last_name: entity.last_name,
      country: entity.country,
      phone: entity.phone,
      professional_title: entity.professional_title,
      bio: entity.bio,
      years_of_experience: entity.years_of_experience,
      employment_type: entity.employment_type as EmploymentType,
      work_preference: entity.work_preference as WorkPreference,
      skills: entity.skills,
      resume_url: entity.resume_url,
      portfolio_url: entity.portfolio_url,
      linkedin_url: entity.linkedin_url,
      avatar_url: entity.avatar_url,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
