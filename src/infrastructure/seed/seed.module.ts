import { Module } from "@nestjs/common";
import { RolesUtil } from "@/common/utils/roles.util";
import { SeedService } from "./seed.service";

@Module({
  providers: [SeedService, RolesUtil],
  exports: [SeedService],
})
export class SeedModule {}
