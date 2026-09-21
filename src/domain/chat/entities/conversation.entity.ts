import { ConversationProps } from "../interface/chat.interface";
import { ConversationStatus } from "@/common";

export class Conversation {
  private constructor(private readonly props: ConversationProps) {}

  static create(
    props: Omit<
      ConversationProps,
      | "id"
      | "created_at"
      | "updated_at"
      | "last_message_at"
      | "last_message_preview"
    >,
  ): Conversation {
    const now = new Date();
    return new Conversation({
      ...props,
      status: props.status ?? ConversationStatus.PENDING,
      last_message_at: null,
      last_message_preview: null,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ConversationProps): Conversation {
    return new Conversation({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get job_id(): string | undefined {
    return this.props.job_id;
  }

  get created_by(): string {
    return this.props.created_by;
  }

  get status(): ConversationStatus {
    return this.props.status ?? ConversationStatus.ACCEPTED;
  }

  setStatus(status: ConversationStatus): void {
    this.props.status = status;
    this.props.updated_at = new Date();
  }

  get last_message_at(): Date | null | undefined {
    return this.props.last_message_at;
  }

  get last_message_preview(): string | null | undefined {
    return this.props.last_message_preview;
  }

  get created_at(): Date {
    return this.props.created_at;
  }

  get updated_at(): Date {
    return this.props.updated_at;
  }

  markLastMessage(body: string): void {
    this.props.last_message_at = new Date();
    this.props.last_message_preview =
      body.length > 200 ? `${body.slice(0, 197)}...` : body;
    this.props.updated_at = this.props.last_message_at;
  }

  snapshot(): ConversationProps {
    return { ...this.props };
  }
}
