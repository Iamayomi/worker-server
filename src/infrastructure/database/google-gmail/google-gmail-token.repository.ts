import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GoogleGmailToken } from "./google-gmail-token.entity";
import { GoogleGmailToken as DomainGoogleGmailToken } from "@/domain/google-gmail/entities/google-gmail-token.entity";
import { GoogleGmailTokenData as GoogleGmailTokenUpsertData } from "@/domain/google-gmail/interface/google-gmail.interface";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class GoogleGmailTokenRepository extends TypeOrmBaseRepository<GoogleGmailToken> {
  constructor(
    @InjectRepository(GoogleGmailToken)
    private readonly tokenRepository: Repository<GoogleGmailToken>,
  ) {
    super(tokenRepository);
  }

  async findByUserId(userId: string): Promise<DomainGoogleGmailToken | null> {
    const entity = await this.tokenRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<DomainGoogleGmailToken | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async findByGoogleGmail(
    googleGmail: string,
  ): Promise<DomainGoogleGmailToken | null> {
    const entity = await this.findOne({ google_gmail: googleGmail });
    return entity ? this.toDomain(entity) : null;
  }

  async existsForUser(userId: string): Promise<boolean> {
    const entity = await this.tokenRepository.findOne({
      where: { user_id: userId },
      select: { id: true },
    });
    return !!entity;
  }

  async countConnected(): Promise<number> {
    return this.tokenRepository.count();
  }

  async createFromDomain(
    token: DomainGoogleGmailToken,
  ): Promise<DomainGoogleGmailToken> {
    const created = await this.create(token.snapshot());
    return this.toDomain(created);
  }

  async updateFromDomain(
    token: DomainGoogleGmailToken,
  ): Promise<DomainGoogleGmailToken> {
    const props = token.snapshot();
    if (!props.id) {
      throw new Error("Cannot update a Google Gmail token without an id");
    }
    const updated = await this.tokenRepository.save({
      id: props.id,
      google_gmail: props.google_gmail,
      access_token_enc: props.access_token_enc,
      refresh_token_enc: props.refresh_token_enc,
      expires_at: props.expires_at,
      scopes: props.scopes,
    });
    return this.toDomain(updated);
  }

  async upsertForUser(
    userId: string,
    data: GoogleGmailTokenUpsertData,
  ): Promise<DomainGoogleGmailToken> {
    let domain = await this.findByUserId(userId);
    if (domain) {
      domain = domain.update({
        google_gmail: data.googleEmail,
        access_token_enc: data.accessTokenEnc,
        refresh_token_enc: data.refreshTokenEnc,
        expires_at: data.expiresAt,
        scopes: data.scopes,
      });
      return this.updateFromDomain(domain);
    }
    domain = DomainGoogleGmailToken.create({
      user_id: userId,
      google_gmail: data.googleEmail,
      access_token_enc: data.accessTokenEnc,
      refresh_token_enc: data.refreshTokenEnc,
      expires_at: data.expiresAt,
      scopes: data.scopes,
    });
    return this.createFromDomain(domain);
  }

  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.deleteMany({ user_id: userId });
    return result.deletedCount;
  }

  async removeDomain(token: DomainGoogleGmailToken): Promise<void> {
    const props = token.snapshot();
    if (props.id) {
      await this.tokenRepository.softDelete({ id: props.id });
    }
  }

  async listConnected(
    page: number,
    limit: number,
  ): Promise<{ tokens: DomainGoogleGmailToken[]; total: number }> {
    const qb = this.tokenRepository.createQueryBuilder("t");

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("t.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();

    return {
      tokens: rows.map(entity => this.toDomain(entity)),
      total,
    };
  }

  async listConnectedByScopes(
    scope: string,
    page: number,
    limit: number,
  ): Promise<{ tokens: DomainGoogleGmailToken[]; total: number }> {
    const qb = this.tokenRepository
      .createQueryBuilder("t")
      .where("t.scopes @> ARRAY[:scope]::text[]", { scope });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("t.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();

    return {
      tokens: rows.map(entity => this.toDomain(entity)),
      total,
    };
  }

  toDomain(entity: GoogleGmailToken): DomainGoogleGmailToken {
    return DomainGoogleGmailToken.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      google_gmail: entity.google_gmail,
      access_token_enc: entity.access_token_enc,
      refresh_token_enc: entity.refresh_token_enc,
      expires_at: entity.expires_at,
      scopes: entity.scopes,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
