import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TalentEntity } from "./talent.entity";
import { Talent } from "@/domain/talent/entities/talent.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class TalentRepository extends TypeOrmBaseRepository<TalentEntity> {
  constructor(
    @InjectRepository(TalentEntity)
    private readonly talentRepository: Repository<TalentEntity>,
  ) {
    super(talentRepository);
  }

  async findByUserId(userId: string): Promise<Talent | null> {
    const entity = await this.talentRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<Talent | null> {
    const entity = await this.talentRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Talent): Partial<TalentEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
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
      github_url: props.github_url,
      avatar_url: props.avatar_url,
      languages: props.languages,
      availability_status: props.availability_status,
    };
  }

  async save(profile: Talent): Promise<Talent> {
    const props = profile.snapshot();
    const entity = await this.talentRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Talent not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.talentRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: TalentEntity): Talent {
    return Talent.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      first_name: entity.first_name,
      last_name: entity.last_name,
      country: entity.country,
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
      github_url: entity.github_url,
      avatar_url: entity.avatar_url,
      languages: entity.languages,
      availability_status: entity.availability_status,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
