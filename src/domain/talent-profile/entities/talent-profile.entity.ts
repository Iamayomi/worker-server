import {
  EmploymentType,
  WorkPreference,
  ProfileVisibility,
  BadgeTier,
} from "@/common";
import {
  TalentProfileProps,
  TalentProfileData,
} from "../interface/talent-profile.interface";

export class TalentProfile {
  private constructor(private readonly props: TalentProfileProps) {}

  static create(
    props: Omit<TalentProfileProps, "id" | "created_at" | "updated_at">,
  ): TalentProfile {
    const now = new Date();
    return new TalentProfile({
      ...props,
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

  get country(): string | undefined {
    return this.props.country;
  }

  get state_of_residence(): string | undefined {
    return this.props.state_of_residence;
  }

  get gender(): string | undefined {
    return this.props.gender;
  }

  get phone(): string | undefined {
    return this.props.phone;
  }

  get professional_title(): string | undefined {
    return this.props.professional_title;
  }

  get years_of_experience(): number | undefined {
    return this.props.years_of_experience;
  }

  get employment_type(): EmploymentType | undefined {
    return this.props.employment_type;
  }

  get work_preference(): WorkPreference | undefined {
    return this.props.work_preference;
  }

  get skills(): string[] | undefined {
    return this.props.skills;
  }

  get resume_url(): string | undefined {
    return this.props.resume_url;
  }

  get portfolio_url(): string | undefined {
    return this.props.portfolio_url;
  }

  get linkedin_url(): string | undefined {
    return this.props.linkedin_url;
  }

  get visibility(): ProfileVisibility | undefined {
    return this.props.visibility;
  }

  get badgeTier(): BadgeTier | undefined {
    return this.props.badgeTier;
  }

  get badgeExpiresAt(): Date | null | undefined {
    return this.props.badgeExpiresAt;
  }

  withBadge(tier: BadgeTier, expiresAt: Date | null): TalentProfile {
    return new TalentProfile({
      ...this.props,
      badgeTier: tier,
      badgeExpiresAt: expiresAt,
    });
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
      id: this.props.id ?? "",
      userId: this.props.user_id,
      firstName: this.props.first_name,
      lastName: this.props.last_name,
      country: this.props.country,
      stateOfResidence: this.props.state_of_residence,
      gender: this.props.gender,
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
      visibility: this.props.visibility,
      salaryMin:
        this.props.salary_min != null ? Number(this.props.salary_min) : null,
      salaryMax:
        this.props.salary_max != null ? Number(this.props.salary_max) : null,
      salaryCurrency: this.props.salary_currency,
      availabilityDate: this.props.availability_date,
      openToWork: this.props.open_to_work,
      lastActiveAt: this.props.last_active_at,
      badgeTier: this.props.badgeTier ?? undefined,
      badgeExpiresAt: this.props.badgeExpiresAt
        ? this.props.badgeExpiresAt.toISOString()
        : null,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
