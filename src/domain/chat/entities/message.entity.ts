import { MessageStatus } from "@/common";
import { MessageProps, MessageResponse } from "../interface/chat.interface";

export class Message {
  private constructor(private readonly props: MessageProps) {}

  static create(
    props: Omit<MessageProps, "id" | "status" | "created_at" | "updated_at"> & {
      id?: string;
    },
  ): Message {
    const now = new Date();
    return new Message({
      ...props,
      status: MessageStatus.SENT,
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

  get conversationId(): string {
    return this.props.conversationId;
  }

  get senderId(): string {
    return this.props.senderId;
  }

  get content(): string {
    return this.props.content;
  }

  get status(): MessageStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.created_at;
  }

  get updatedAt(): Date {
    return this.props.updated_at;
  }

  markAsDelivered(): Message {
    return new Message({
      ...this.props,
      status: MessageStatus.DELIVERED,
      updated_at: new Date(),
    });
  }

  markAsRead(): Message {
    return new Message({
      ...this.props,
      status: MessageStatus.READ,
      updated_at: new Date(),
    });
  }

  updateStatus(status: MessageStatus): Message {
    return new Message({
      ...this.props,
      status,
      updated_at: new Date(),
    });
  }

  snapshot(): MessageProps {
    return {
      id: this.props.id,
      conversationId: this.props.conversationId,
      senderId: this.props.senderId,
      content: this.props.content,
      status: this.props.status,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }

  toJSON(): MessageResponse {
    return {
      id: this.props.id ?? "",
      conversationId: this.props.conversationId,
      senderId: this.props.senderId,
      content: this.props.content,
      status: this.props.status,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
