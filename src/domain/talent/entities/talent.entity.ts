import { TalentProps, TalentData } from "../interface/talent.interface";

export class Talent {
  private constructor(private readonly props: TalentProps) {}

  static create(
    props: Omit<TalentProps, "id" | "created_at" | "updated_at">,
  ): Talent {
    const now = new Date();
    return new Talent({
      ...props,
      skills: props.skills ?? [],
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: TalentProps): Talent {
    return new Talent({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get first_name(): string {
    return this.props.first_name;
  }

  get last_name(): string {
    return this.props.last_name;
  }

  update(patch: Partial<TalentProps>): Talent {
    return new Talent({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): TalentProps {
    return { ...this.props };
  }

  toJSON(): TalentData {
    return {
      id: this.props.id,
      userId: this.props.user_id,
      firstName: this.props.first_name,
      lastName: this.props.last_name,
      country: this.props.country,
      phone: this.props.phone,
      professionalTitle: this.props.professional_title,
      bio: this.props.bio,
      yearsOfExperience: this.props.years_of_experience,
      employmentType: this.props.employment_type,
      workPreference: this.props.work_preference,
      skills: this.props.skills,
      resumeUrl: this.props.resume_url,
      portfolioUrl: this.props.portfolio_url,
      linkedinUrl: this.props.linkedin_url,
      githubUrl: this.props.github_url,
      avatarUrl: this.props.avatar_url,
      languages: this.props.languages,
      availabilityStatus: this.props.availability_status,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
