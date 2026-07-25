export class ConversationParticipant {
  constructor(
    public readonly id: string,
    public readonly conversationId: string,
    public readonly userId: string,
    public readonly lastReadAt: Date | null,
    public readonly createdAt: Date,
  ) {}

  static create(
    id: string,
    conversationId: string,
    userId: string,
  ): ConversationParticipant {
    return new ConversationParticipant(
      id,
      conversationId,
      userId,
      null,
      new Date(),
    );
  }

  static fromPersistence(props: {
    id: string;
    conversationId: string;
    userId: string;
    lastReadAt: Date | null;
    created_at: Date;
  }): ConversationParticipant {
    return new ConversationParticipant(
      props.id,
      props.conversationId,
      props.userId,
      props.lastReadAt,
      props.created_at,
    );
  }

  updateLastReadAt(date: Date): ConversationParticipant {
    return new ConversationParticipant(
      this.id,
      this.conversationId,
      this.userId,
      date,
      this.createdAt,
    );
  }
}
