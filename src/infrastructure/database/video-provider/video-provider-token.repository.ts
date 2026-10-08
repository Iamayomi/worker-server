import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { VideoProviderToken } from "./video-provider-token.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class VideoProviderTokenRepository extends TypeOrmBaseRepository<VideoProviderToken> {
  constructor(
    @InjectRepository(VideoProviderToken)
    private readonly tokens: Repository<VideoProviderToken>,
  ) {
    super(tokens);
  }

  findConnection(userId: string, provider: string) {
    return this.tokens.findOne({ where: { user_id: userId, provider } });
  }

  async upsertConnection(
    input: Partial<VideoProviderToken> & { user_id: string; provider: string },
  ) {
    const existing = await this.findConnection(input.user_id, input.provider);
    if (!existing) return this.create(input);
    Object.assign(existing, input);
    return this.tokens.save(existing);
  }

  async deleteConnection(userId: string, provider: string): Promise<void> {
    await this.tokens.delete({ user_id: userId, provider });
  }
}
