import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TypeOrmBaseRepository } from "../base";
import { GoogleGmailToken } from "./google-gmail-token.entity";

export interface GoogleGmailTokenData {
  googleEmail?: string;
  accessTokenEnc: string;
  refreshTokenEnc?: string;
  expiresAt?: Date;
  scopes?: string[];
}

@Injectable()
export class GoogleGmailTokenRepository extends TypeOrmBaseRepository<GoogleGmailToken> {
  constructor(
    @InjectRepository(GoogleGmailToken)
    private readonly tokenRepo: Repository<GoogleGmailToken>,
  ) {
    super(tokenRepo);
  }

  async findByUserId(userId: string): Promise<GoogleGmailToken | null> {
    return this.findOne({ user_id: userId });
  }

  async upsertForUser(
    userId: string,
    data: GoogleGmailTokenData,
  ): Promise<GoogleGmailToken> {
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
