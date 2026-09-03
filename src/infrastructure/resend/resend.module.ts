import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ResendService } from "./resend.service";
import { TemplateRendererService } from "./template-renderer.service";

@Module({
  imports: [ConfigModule],
  providers: [ResendService, TemplateRendererService],
  exports: [ResendService, TemplateRendererService],
})
export class ResendModule {}
