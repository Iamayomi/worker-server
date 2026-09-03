import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { FlutterwaveService } from "./flutterwave.service";

@Module({
  imports: [ConfigModule],
  providers: [FlutterwaveService],
  exports: [FlutterwaveService],
})
export class FlutterwaveModule {}
