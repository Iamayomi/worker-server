import { SetMetadata } from "@nestjs/common";

/**
 * Turnstile metadata key used by the global guard to detect endpoints that
 * must present a valid Cloudflare Turnstile token (browser-generated).
 */
export const REQUIRE_TURNSTILE_KEY = "turnstile:required";

/**
 * Mark an endpoint as requiring a valid Cloudflare Turnstile token.
 *
 * Public, browser-driven endpoints (register, login, subscribe, password
 * flows) should be annotated so the global `TurnstileGuard` verifies the
 * `cf-turnstile-response` header before the handler runs. Skipped entirely
 * when Turnstile is not configured (dev/test).
 */
export const RequireTurnstile = () =>
  SetMetadata(REQUIRE_TURNSTILE_KEY, true);