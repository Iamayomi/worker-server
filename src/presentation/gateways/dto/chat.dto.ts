import {
  IsString,
  IsUUID,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  Min,
  Max,
} from "class-validator";

export class CreateConversationDto {
  @IsUUID()
  @IsNotEmpty()
  userId1: string;

  @IsUUID()
  @IsNotEmpty()
  userId2: string;
}

export class GetConversationsDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;
}

export class GetMessagesDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;

  @IsOptional()
  @Min(1)
  page?: number;

  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class SendMessageDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content: string;
}

export class MarkAsReadDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;

  @IsUUID()
  @IsNotEmpty()
  userId: string;
}

export class TypingDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;
}

export class ReadDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;
}

export class JoinDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;
}

export class GetParticipantsDto {
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;

  @IsUUID()
  @IsNotEmpty()
  userId: string;
}
