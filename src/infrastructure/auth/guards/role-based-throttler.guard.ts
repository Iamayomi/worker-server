import { Injectable } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerRequest } from "@nestjs/throttler";
import { UserRole } from "@/common";
import { RATE_LIMIT_CONSTANTS } from "@/common/constants/http.constants";

@Injectable()
export class RoleBasedThrottlerGuard extends ThrottlerGuard {
  protected async handleRequest(
    requestProps: ThrottlerRequest,
  ): Promise<boolean> {
    const {
      context,
      limit,
      ttl,
      throttler,
      blockDuration,
      generateKey,
      getTracker,
    } = requestProps;
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    let adjustedLimit = limit;
    if (user?.roles?.includes(UserRole.SUPER_ADMIN)) {
      adjustedLimit = RATE_LIMIT_CONSTANTS.DEFAULT_MAX_REQUESTS * 5;
    } else if (
      user?.roles?.includes(UserRole.MODERATOR) ||
      user?.roles?.includes(UserRole.SUPPORT)
    ) {
      adjustedLimit = RATE_LIMIT_CONSTANTS.DEFAULT_MAX_REQUESTS * 3;
    }

    return super.handleRequest({
      context,
      limit: adjustedLimit,
      ttl,
      throttler,
      blockDuration,
      generateKey,
      getTracker,
    });
  }
}
