import { ConversationType } from "@/common";
import {
  ConversationProps,
  ConversationResponse,
} from "../interface/chat.interface";

export class Conversation {
  private constructor(private readonly props: ConversationProps) {}

  static create(
    props: Omit<ConversationProps, "id" | "created_at" | "updated_at"> & {
      id?: string;
    },
  ): Conversation {
    const now = new Date();
    return new Conversation({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static createDirect(): Conversation {
    return Conversation.create({
      type: ConversationType.DIRECT,
    });
  }

  static fromPersistence(props: ConversationProps): Conversation {
    return new Conversation({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get type(): ConversationType {
    return this.props.type;
  }

  get createdAt(): Date {
    return this.props.created_at;
  }

  get updatedAt(): Date {
    return this.props.updated_at;
  }

  update(patch: Partial<ConversationProps>): Conversation {
    return new Conversation({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ConversationProps {
    return {
      id: this.props.id,
      type: this.props.type,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }

  toJSON(): ConversationResponse {
    return {
      id: this.props.id ?? "",
      type: this.props.type,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
