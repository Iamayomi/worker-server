import { Injectable } from "@nestjs/common";
import { ResendService } from "@/infrastructure/resend/resend.service";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";

@Injectable()
export class SendRenewalRemindersUsecase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly resend: ResendService,
  ) {}

  async execute(): Promise<{ sent: number; failed: number }> {
    const from = new Date();
    const to = new Date(from.getTime() + 3 * 24 * 60 * 60 * 1000);
    const due = await this.subscriptionRepo.findRenewalsDue(from, to);
    let sent = 0;
    let failed = 0;
    for (const item of due) {
      const result = await this.resend.sendEmail({
        to: item.email,
        subject: "Your Worker subscription renews soon",
        html: `<p>Your ${item.plan} subscription is scheduled to renew on ${item.dueDate.toLocaleDateString()}.</p><p>Manage your subscription from Billing in Worker.</p>`,
      });
      if (result.success) sent += 1;
      else failed += 1;
    }
    return { sent, failed };
  }
}
