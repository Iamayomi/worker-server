import {
  HireRatingProps,
  HireRatingData,
} from "../interface/analytics.interface";

export class HireRating {
  private constructor(public readonly props: HireRatingProps) {}

  static create(
    input: Pick<
      HireRatingProps,
      "application_id" | "job_id" | "talent_profile_id" | "client_profile_id"
    > & {
      rating: number;
      review?: string;
    },
  ): HireRating {
    const now = new Date();
    return new HireRating({
      ...input,
      review: input.review ?? null,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: HireRatingProps): HireRating {
    return new HireRating({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get rating(): number {
    return this.props.rating;
  }

  snapshot(): HireRatingProps {
    return { ...this.props };
  }

  toJSON(): HireRatingData {
    return {
      id: this.props.id,
      application_id: this.props.application_id,
      job_id: this.props.job_id,
      talent_profile_id: this.props.talent_profile_id,
      client_profile_id: this.props.client_profile_id,
      rating: this.props.rating,
      review: this.props.review ?? null,
      created_at: this.props.created_at,
    };
  }
}
