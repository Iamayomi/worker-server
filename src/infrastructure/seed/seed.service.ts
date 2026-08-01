import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { hash } from "bcryptjs";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../database/user/user.entity";
import { UserRole, AccountType, UserStatus } from "../../common";
import { RolesUtil } from "../../common/utils/roles.util";

import { superAdminSeed } from "./data";

const DEFAULT_PASSWORD = "Password123!";

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly rolesUtil: RolesUtil,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async seed(): Promise<void> {
    const passwordHash = await hash(DEFAULT_PASSWORD, 12);

    this.logger.log("Starting database seed...");

    await this.seedSuperAdmin(passwordHash);

    this.logger.log(`Seed complete`);
  }

  private async seedSuperAdmin(passwordHash: string): Promise<void> {
    const email =
      this.configService.get<string>("SUPER_ADMIN_EMAIL") ||
      superAdminSeed.email;

    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      this.logger.verbose(`Super admin already exists: ${email}`);
      return;
    }

    await this.userRepo.save(
      this.userRepo.create({
        email,
        password_hash: passwordHash,
        account_type: AccountType.CLIENT,
        roles: this.rolesUtil.buildDefaultRoles([UserRole.SUPER_ADMIN]),
        status: UserStatus.ACTIVE,
      }),
    );

    this.logger.log(`Super admin created: ${email}`);
  }
}
