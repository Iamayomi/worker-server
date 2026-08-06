import { MessageProps } from "../interface/chat.interface";

export class Message {
  private constructor(private readonly props: MessageProps) {}

  static create(
    props: Omit<MessageProps, "id" | "created_at" | "updated_at">,
  ): Message {
    const now = new Date();
    return new Message({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: MessageProps): Message {
    return new Message({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get conversation_id(): string {
    return this.props.conversation_id;
  }

  get sender_id(): string {
    return this.props.sender_id;
  }

  get body(): string {
    return this.props.body;
  }

  get attachment_url(): string | null | undefined {
    return this.props.attachment_url;
  }

  get attachment_name(): string | null | undefined {
    return this.props.attachment_name;
  }

  get attachment_size(): number | null | undefined {
    return this.props.attachment_size;
  }

  get attachment_type(): string | null | undefined {
    return this.props.attachment_type;
  }

  get created_at(): Date {
    return this.props.created_at;
  }

  snapshot(): MessageProps {
    return { ...this.props };
  }
}
