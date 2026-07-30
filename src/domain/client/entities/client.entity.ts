import {
  ClientProps,
  ClientData,
} from "../interface/client.interface";

export class Client {
  private constructor(private readonly props: ClientProps) {}

  static create(
    props: Omit<ClientProps, "id" | "created_at" | "updated_at">,
  ): Client {
    const now = new Date();
    return new Client({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ClientProps): Client {
    return new Client({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get company_name(): string | undefined {
    return this.props.company_name;
  }

  update(patch: Partial<ClientProps>): Client {
    return new Client({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ClientProps {
    return { ...this.props };
  }

  toJSON(): ClientData {
    return {
      id: this.props.id,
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
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
