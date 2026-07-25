import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { VIRUS_SCANNER } from "@/common";
import { ClamAVService } from "./clamav.service";

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: VIRUS_SCANNER,
      useClass: ClamAVService,
    },
    ClamAVService,
  ],
  exports: [VIRUS_SCANNER, ClamAVService],
})
export class SecurityModule {}
