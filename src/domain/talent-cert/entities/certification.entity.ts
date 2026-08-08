import {
  CertificationProps,
  CertificationData,
} from "../interface/certification.interface";

export class Certification {
  private constructor(private readonly props: CertificationProps) {}

  static create(
    props: Omit<CertificationProps, "id" | "created_at" | "updated_at">,
  ): Certification {
    const now = new Date();
    return new Certification({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CertificationProps): Certification {
    return new Certification({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_id(): string {
    return this.props.talent_id;
  }

  update(patch: Partial<CertificationProps>): Certification {
    return new Certification({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): CertificationProps {
    return { ...this.props };
  }

  toJSON(): CertificationData {
    return {
      id: this.props.id ?? "",
      talentId: this.props.talent_id,
      name: this.props.name,
      issuer: this.props.issuer,
      issueDate: this.props.issue_date,
      expiryDate: this.props.expiry_date,
      credentialUrl: this.props.credential_url,
      credentialId: this.props.credential_id,
      description: this.props.description,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
