import { VerificationStatus } from "@/common";
import {
  ClientProfileProps,
  ClientProfileData,
} from "../interface/client-profile.interface";

export class ClientProfile {
  private constructor(private readonly props: ClientProfileProps) {}

  static create(
    props: Omit<ClientProfileProps, "id" | "created_at" | "updated_at">,
  ): ClientProfile {
    const now = new Date();
    return new ClientProfile({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ClientProfileProps): ClientProfile {
    return new ClientProfile({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get company_name(): string {
    return this.props.company_name;
  }

  get industry(): string | undefined {
    return this.props.industry;
  }

  get company_size(): string | undefined {
    return this.props.company_size;
  }

  get website(): string | undefined {
    return this.props.website;
  }

  get country(): string | undefined {
    return this.props.country;
  }

  get company_description(): string | undefined {
    return this.props.company_description;
  }

  get logo_url(): string | undefined {
    return this.props.logo_url;
  }

  get contact_first_name(): string {
    return this.props.contact_first_name;
  }

  get contact_last_name(): string {
    return this.props.contact_last_name;
  }

  get phone(): string | undefined {
    return this.props.phone;
  }

  get verification_status(): VerificationStatus | undefined {
    return this.props.verification_status;
  }

  update(patch: Partial<ClientProfileProps>): ClientProfile {
    return new ClientProfile({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ClientProfileProps {
    return { ...this.props };
  }

  toJSON(): ClientProfileData {
    return {
      id: this.props.id ?? "",
      userId: this.props.user_id,
      companyName: this.props.company_name,
      industry: this.props.industry,
      companySize: this.props.company_size,
      website: this.props.website,
      country: this.props.country,
      companyDescription: this.props.company_description,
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
