import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DeviceToken } from "./device-token.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class DeviceTokenRepository extends TypeOrmBaseRepository<DeviceToken> {
  constructor(
    @InjectRepository(DeviceToken)
    private readonly deviceTokenRepository: Repository<DeviceToken>,
  ) {
    super(deviceTokenRepository);
  }

  async findByUserId(userId: string): Promise<DeviceToken[]> {
    return this.deviceTokenRepository.find({
      where: { user_id: userId, is_active: true },
    });
  }

  async findByToken(token: string): Promise<DeviceToken | null> {
    return this.deviceTokenRepository.findOne({ where: { token } }) || null;
  }

  async deactivateByUserId(userId: string): Promise<void> {
    await this.deviceTokenRepository.update(
      { user_id: userId, is_active: true },
      { is_active: false },
    );
  }
}
