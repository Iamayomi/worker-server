import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TypeOrmBaseRepository } from "../base";
import { OutlookToken } from "./outlook-token.entity";

export interface OutlookTokenData {
  outlookEmail?: string;
  accessTokenEnc: string;
  refreshTokenEnc?: string;
  expiresAt?: Date;
  scopes?: string[];
}

@Injectable()
export class OutlookTokenRepository extends TypeOrmBaseRepository<OutlookToken> {
  constructor(
    @InjectRepository(OutlookToken)
    private readonly tokenRepo: Repository<OutlookToken>,
  ) {
    super(tokenRepo);
  }

  async findByUserId(userId: string): Promise<OutlookToken | null> {
    return this.findOne({ user_id: userId });
  }

  async upsertForUser(
    userId: string,
    data: OutlookTokenData,
  ): Promise<OutlookToken> {
    const existing = await this.findByUserId(userId);
    if (existing) {
      Object.assign(existing, {
        outlook_email: data.outlookEmail,
        access_token_enc: data.accessTokenEnc,
        refresh_token_enc: data.refreshTokenEnc,
        expires_at: data.expiresAt,
        scopes: data.scopes,
      });
      return this.tokenRepo.save(existing);
    }
    return this.create({
      user_id: userId,
      outlook_email: data.outlookEmail,
      access_token_enc: data.accessTokenEnc,
      refresh_token_enc: data.refreshTokenEnc,
      expires_at: data.expiresAt,
      scopes: data.scopes,
    });
  }

  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.tokenRepo.delete({ user_id: userId });
    return result.affected ?? 0;
  }
}
