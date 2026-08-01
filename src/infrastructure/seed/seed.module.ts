import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../database/user/user.entity";
import { RolesUtil } from "@/common/utils/roles.util";
import { SeedService } from "./seed.service";

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [SeedService, RolesUtil],
  exports: [SeedService],
})
export class SeedModule {}
