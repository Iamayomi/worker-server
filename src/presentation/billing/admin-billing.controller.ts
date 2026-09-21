import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Body,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole, BillingInterval } from "@/common";
import { GetAdminBillingSummaryUseCase } from "@/domain/billing/use-cases/get-admin-billing-summary.usecase";
import { ListAdminInvoicesUseCase } from "@/domain/billing/use-cases/list-admin-invoices.usecase";
import { ListAdminSubscriptionsUseCase } from "@/domain/subscription/use-cases/list-admin-subscriptions.usecase";
import { AdminCancelSubscriptionUseCase } from "@/domain/subscription/use-cases/admin-cancel-subscription.usecase";
import { AdminResumeSubscriptionUseCase } from "@/domain/subscription/use-cases/admin-resume-subscription.usecase";
import { AdminChangePlanUseCase } from "@/domain/subscription/use-cases/admin-change-plan.usecase";
import { AdminCreateSubscriptionUseCase } from "@/domain/subscription/use-cases/admin-create-subscription.usecase";
import { AdminUpdateSubscriptionUseCase } from "@/domain/subscription/use-cases/admin-update-subscription.usecase";
import {
  AdminSummaryQueryDto,
  AdminListSubscriptionsQueryDto,
  AdminListInvoicesQueryDto,
  AdminSubscriptionIdParamDto,
  AdminChangePlanDto,
  AdminCreateSubscriptionDto,
  AdminUpdateSubscriptionDto,
} from "./dto/admin-billing.dto";

@ApiTags("Admin Billing")
@Controller("admin/billing")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
export class AdminBillingController {
  constructor(
    private readonly getAdminBillingSummaryUseCase: GetAdminBillingSummaryUseCase,
    private readonly listAdminSubscriptionsUseCase: ListAdminSubscriptionsUseCase,
    private readonly listAdminInvoicesUseCase: ListAdminInvoicesUseCase,
    private readonly adminCancelSubscriptionUseCase: AdminCancelSubscriptionUseCase,
    private readonly adminResumeSubscriptionUseCase: AdminResumeSubscriptionUseCase,
    private readonly adminChangePlanUseCase: AdminChangePlanUseCase,
    private readonly adminCreateSubscriptionUseCase: AdminCreateSubscriptionUseCase,
    private readonly adminUpdateSubscriptionUseCase: AdminUpdateSubscriptionUseCase,
  ) {}

  @Get("summary")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Billing & revenue summary (admin only)",
    description:
      "Returns subscriptions, MRR, paid revenue, plan distribution and webhook counts. Restricted to admin roles.",
  })
  summary(@Query() query: AdminSummaryQueryDto) {
    return this.getAdminBillingSummaryUseCase.execute(query.months ?? 6);
  }

  @Get("subscriptions")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List subscriptions (admin only)",
    description:
      "Paginated subscriptions with the owning user's email, optionally filtered by status or plan. Restricted to admin roles.",
  })
  listSubscriptions(@Query() query: AdminListSubscriptionsQueryDto) {
    return this.listAdminSubscriptionsUseCase.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      status: query.status,
      plan: query.plan,
    });
  }

  @Get("invoices")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List invoices (admin only)",
    description:
      "Paginated invoices with the owning user's email, optionally filtered by status. Restricted to admin roles.",
  })
  listInvoices(@Query() query: AdminListInvoicesQueryDto) {
    return this.listAdminInvoicesUseCase.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      status: query.status,
    });
  }

  @Post("subscriptions/:id/cancel")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Cancel a subscription (admin only)",
    description:
      "Schedules an active subscription to cancel at the end of its current period. Restricted to admin roles.",
  })
  cancelSubscription(@Param() params: AdminSubscriptionIdParamDto) {
    return this.adminCancelSubscriptionUseCase.execute(params.id);
  }

  @Post("subscriptions/:id/resume")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Resume a subscription (admin only)",
    description:
      "Clears a pending end-of-period cancellation on a subscription. Restricted to admin roles.",
  })
  resumeSubscription(@Param() params: AdminSubscriptionIdParamDto) {
    return this.adminResumeSubscriptionUseCase.execute(params.id);
  }

  @Post("subscriptions")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Create a subscription for a user (admin only)",
    description:
      "Creates a subscription for the given user (email or id) on the canonical NGN price book. Restricted to admin roles.",
  })
  createSubscription(@Body() dto: AdminCreateSubscriptionDto) {
    return this.adminCreateSubscriptionUseCase.execute({
      user: dto.user,
      plan: dto.plan,
      interval: dto.interval ?? BillingInterval.MONTHLY,
      status: dto.status,
    });
  }

  @Patch("subscriptions/:id")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Update a subscription (admin only)",
    description:
      "Reassigns the owning user and/or updates plan, interval or status. Restricted to admin roles.",
  })
  updateSubscription(
    @Param() params: AdminSubscriptionIdParamDto,
    @Body() dto: AdminUpdateSubscriptionDto,
  ) {
    return this.adminUpdateSubscriptionUseCase.execute({
      subscriptionId: params.id,
      user: dto.user,
      plan: dto.plan,
      interval: dto.interval,
      status: dto.status,
    });
  }

  @Patch("subscriptions/:id/plan")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Change a subscription plan (admin only)",
    description:
      "Overrides a subscription's plan and interval, pricing by the canonical NGN price book. Restricted to admin roles.",
  })
  changePlan(
    @Param() params: AdminSubscriptionIdParamDto,
    @Body() dto: AdminChangePlanDto,
  ) {
    return this.adminChangePlanUseCase.execute({
      subscriptionId: params.id,
      plan: dto.plan,
      interval: dto.interval,
    });
  }
}
