import { PartnerProps, PartnerData } from "../interface/partner.interface";

export class Partner {
  private constructor(private readonly props: PartnerProps) {}

  static create(
    props: Omit<PartnerProps, "id" | "created_at" | "updated_at">
  ): Partner {
    const now = new Date();
    return new Partner({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: PartnerProps): Partner {
    return new Partner({ ...props });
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

  update(patch: Partial<PartnerProps>): Partner {
    return new Partner({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): PartnerProps {
    return { ...this.props };
  }

  toJSON(): PartnerData {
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
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
