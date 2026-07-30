import {
  ConversationParticipantProps,
  ConversationParticipantData,
} from "../interface/chat.interface";

export class ConversationParticipant {
  private constructor(private readonly props: ConversationParticipantProps) {}

  static create(
    props: Omit<
      ConversationParticipantProps,
      "id" | "created_at" | "last_read_at"
    >,
  ): ConversationParticipant {
    return new ConversationParticipant({
      ...props,
      last_read_at: null,
      created_at: new Date(),
    });
  }

  static fromPersistence(
    props: ConversationParticipantProps,
  ): ConversationParticipant {
    return new ConversationParticipant({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get conversationId(): string {
    return this.props.conversation_id;
  }

  get userId(): string {
    return this.props.user_id;
  }

  get lastReadAt(): Date | null {
    return this.props.last_read_at;
  }

  get createdAt(): Date {
    return this.props.created_at;
  }

  update(
    patch: Partial<ConversationParticipantProps>,
  ): ConversationParticipant {
    return new ConversationParticipant({
      ...this.props,
      ...patch,
    });
  }

  updateLastReadAt(date: Date): ConversationParticipant {
    return this.update({ last_read_at: date });
  }

  snapshot(): ConversationParticipantProps {
    return { ...this.props };
  }

  toJSON(): ConversationParticipantData {
    return {
      id: this.props.id,
      conversationId: this.props.conversation_id,
      userId: this.props.user_id,
      lastReadAt: this.props.last_read_at,
      createdAt: this.props.created_at,
    };
  }
}
