import {
  JobAlertSubscriptionProps,
  JobAlertSubscriptionData,
} from "../interface/job-alert-subscription.interface";

export class JobAlertSubscription {
  private constructor(private readonly props: JobAlertSubscriptionProps) {}

  static create(
    props: Omit<JobAlertSubscriptionProps, "id" | "created_at" | "updated_at">,
  ): JobAlertSubscription {
    const now = new Date();
    return new JobAlertSubscription({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(
    props: JobAlertSubscriptionProps,
  ): JobAlertSubscription {
    return new JobAlertSubscription({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  snapshot(): JobAlertSubscriptionProps {
    return { ...this.props };
  }

  toJSON(): JobAlertSubscriptionData {
    return {
      id: this.props.id ?? "",
      email: this.props.email,
      active: this.props.active,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
