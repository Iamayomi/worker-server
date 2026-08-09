import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TypeOrmBaseRepository } from "../base";
import { GoogleCalendarTokenEntity } from "./google-calendar-token.entity";

export interface GoogleCalendarTokenData {
  googleEmail?: string;
  accessTokenEnc: string;
  refreshTokenEnc?: string;
  expiresAt?: Date;
  scopes?: string[];
}

@Injectable()
export class GoogleCalendarTokenRepository extends TypeOrmBaseRepository<GoogleCalendarTokenEntity> {
  constructor(
    @InjectRepository(GoogleCalendarTokenEntity)
    private readonly tokenRepo: Repository<GoogleCalendarTokenEntity>,
  ) {
    super(tokenRepo);
  }

  async findByUserId(
    userId: string,
  ): Promise<GoogleCalendarTokenEntity | null> {
    return this.findOne({ user_id: userId });
  }

  async upsertForUser(
    userId: string,
    data: GoogleCalendarTokenData,
  ): Promise<GoogleCalendarTokenEntity> {
    const existing = await this.findByUserId(userId);
    if (existing) {
      Object.assign(existing, {
        google_email: data.googleEmail,
        access_token_enc: data.accessTokenEnc,
        refresh_token_enc: data.refreshTokenEnc,
        expires_at: data.expiresAt,
        scopes: data.scopes,
      });
      return this.tokenRepo.save(existing);
    }
    return this.create({
      user_id: userId,
      google_email: data.googleEmail,
      access_token_enc: data.accessTokenEnc,
      refresh_token_enc: data.refreshTokenEnc,
      expires_at: data.expiresAt,
      scopes: data.scopes,
    });
  }

  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.deleteMany({ user_id: userId });
    return result.deletedCount;
  }
}
