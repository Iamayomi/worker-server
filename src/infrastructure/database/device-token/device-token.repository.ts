import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DeviceTokenEntity } from "./device-token.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class DeviceTokenRepository extends TypeOrmBaseRepository<DeviceTokenEntity> {
  constructor(
    @InjectRepository(DeviceTokenEntity)
    private readonly deviceTokenRepository: Repository<DeviceTokenEntity>,
  ) {
    super(deviceTokenRepository);
  }

  async findByUserId(userId: string): Promise<DeviceTokenEntity[]> {
    return this.deviceTokenRepository.find({
      where: { user_id: userId, is_active: true },
    });
  }

  async findByToken(token: string): Promise<DeviceTokenEntity | null> {
    return this.deviceTokenRepository.findOne({ where: { token } }) || null;
  }

  async deactivateByUserId(userId: string): Promise<void> {
    await this.deviceTokenRepository.update(
      { user_id: userId, is_active: true },
      { is_active: false },
    );
  }
}
