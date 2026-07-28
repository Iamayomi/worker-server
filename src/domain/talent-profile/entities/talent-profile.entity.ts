import { TalentProfileProps, TalentProfileData } from "../interface/talent-profile.interface";

export class TalentProfile {
  private constructor(private readonly props: TalentProfileProps) {}

  static create(
    props: Omit<TalentProfileProps, "id" | "created_at" | "updated_at"> & {
      id?: string;
    },
  ): TalentProfile {
    const now = new Date();
    return new TalentProfile({
      ...props,
      skills: props.skills ?? [],
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: TalentProfileProps): TalentProfile {
    return new TalentProfile({ ...props });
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

  update(patch: Partial<TalentProfileProps>): TalentProfile {
    return new TalentProfile({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): TalentProfileProps {
    return { ...this.props };
  }

  toJSON(): TalentProfileData {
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
      avatarUrl: this.props.avatar_url,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
