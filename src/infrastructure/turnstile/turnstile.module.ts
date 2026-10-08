import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { TurnstileService } from "./turnstile.service";
import { TurnstileGuard } from "./turnstile.guard";

/**
 * TurnstileModule
 * Registers the global `TurnstileGuard` plus the service it depends on.
 * The guard is inert except on endpoints marked `@RequireTurnstile()`.
 */
@Module({
  providers: [
    TurnstileService,
    TurnstileGuard,
    {
      provide: APP_GUARD,
      useClass: TurnstileGuard,
    },
  ],
  exports: [TurnstileService],
})
export class TurnstileModule {}
