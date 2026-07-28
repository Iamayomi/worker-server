import { PartnerProfileProps, PartnerProfileData } from "../interface/partner-profile.interface";

export class PartnerProfile {
  private constructor(private readonly props: PartnerProfileProps) {}

  static create(
    props: Omit<PartnerProfileProps, "id" | "created_at" | "updated_at"> & {
      id?: string;
    },
  ): PartnerProfile {
    const now = new Date();
    return new PartnerProfile({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: PartnerProfileProps): PartnerProfile {
    return new PartnerProfile({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get organization_name(): string {
    return this.props.organization_name;
  }

  update(patch: Partial<PartnerProfileProps>): PartnerProfile {
    return new PartnerProfile({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): PartnerProfileProps {
    return { ...this.props };
  }

  toJSON(): PartnerProfileData {
    return {
      id: this.props.id,
      userId: this.props.user_id,
      organizationName: this.props.organization_name,
      partnerType: this.props.partner_type,
      website: this.props.website,
      country: this.props.country,
      description: this.props.description,
      logoUrl: this.props.logo_url,
      contactFirstName: this.props.contact_first_name,
      contactLastName: this.props.contact_last_name,
      phone: this.props.phone,
      verificationStatus: this.props.verification_status,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
