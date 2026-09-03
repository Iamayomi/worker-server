import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@/infrastructure/database";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { PlanGuardService } from "./plan-guard.service";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [FlutterwaveService, PlanGuardService],
  exports: [FlutterwaveService, PlanGuardService],
})
export class BillingInfraModule {}
