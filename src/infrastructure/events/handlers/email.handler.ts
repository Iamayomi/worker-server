import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { ResendService } from "@/infrastructure/resend/resend.service";

@Injectable()
export class EmailHandler {
  private readonly logger = new StructuredLogger(EmailHandler.name);

  constructor(private readonly resendService: ResendService) {}

  async sendWelcomeEmail(email: string, accountType?: string, name?: string) {
    this.logger.info("Sending welcome email", { email, accountType });

    await this.resendService.sendEmail({
      to: email,
      template: "welcome-email",
      templateData: {
        name: name || email.split("@")[0],
        accountType,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendVerificationEmail(email: string, code: string, name?: string) {
    this.logger.info("Sending verification email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "email-verification",
      templateData: {
        code,
        name,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendPasswordResetEmail(email: string, code: string, name?: string) {
    this.logger.info("Sending password reset email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "password-reset",
      templateData: {
        code,
        name,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendNewDeviceLoginEmail(
    email: string,
    name: string,
    deviceInfo: string,
    ipAddress: string,
  ) {
    this.logger.info("Sending new device login email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "new-device-login",
      templateData: {
        name: name || email.split("@")[0],
        deviceInfo,
        loginTime: new Date().toLocaleString(),
        ipAddress,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendTeamInvitationEmail(
    email: string,
    code: string,
    opts: {
      name?: string;
      inviterName?: string;
      companyName?: string;
      role?: string;
    } = {},
  ) {
    this.logger.info("Sending team invitation email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "team-invitation",
      templateData: {
        code,
        name: opts.name || email.split("@")[0],
        inviterName: opts.inviterName,
        companyName: opts.companyName,
        role: opts.role,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendTeamMemberInviteEmail(
    email: string,
    tempPassword: string,
    opts: {
      name?: string;
      inviterEmail?: string;
      companyName?: string;
      role?: string;
      loginUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending team member invite email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "team-member-invite",
      templateData: {
        name: opts.name || email.split("@")[0],
        inviterEmail: opts.inviterEmail,
        companyName: opts.companyName || "their team",
        email,
        role: opts.role,
        tempPassword,
        loginUrl: opts.loginUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendAccountAddedEmail(
    email: string,
    tempPassword: string,
    opts: {
      name?: string;
      roles?: string;
      loginUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending account added email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "account-added",
      templateData: {
        name: opts.name || email.split("@")[0],
        email,
        roles: opts.roles,
        tempPassword,
        loginUrl: opts.loginUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendOfferLetterEmail(
    email: string,
    opts: {
      candidateName?: string;
      companyName?: string;
      jobTitle?: string;
      offerUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending offer letter email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "offer-letter",
      templateData: {
        candidateName: opts.candidateName || email.split("@")[0],
        companyName: opts.companyName,
        jobTitle: opts.jobTitle,
        offerUrl: opts.offerUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendApplicationReceivedEmail(
    email: string,
    opts: {
      applicantName?: string;
      companyName?: string;
      jobTitle?: string;
    } = {},
  ) {
    this.logger.info("Sending application received email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "application-received",
      templateData: {
        applicantName: opts.applicantName || email.split("@")[0],
        companyName: opts.companyName,
        jobTitle: opts.jobTitle,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendApplicationRejectedEmail(
    email: string,
    opts: {
      applicantName?: string;
      companyName?: string;
      jobTitle?: string;
      reason?: string;
    } = {},
  ) {
    this.logger.info("Sending application rejected email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "application-rejected",
      templateData: {
        applicantName: opts.applicantName || email.split("@")[0],
        companyName: opts.companyName,
        jobTitle: opts.jobTitle,
        reason: opts.reason,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendEventReminderEmail(
    email: string,
    opts: {
      name?: string;
      eventTitle?: string;
      eventDate?: string;
      eventTime?: string;
      eventLocation?: string;
      eventUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending event reminder email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: "event-reminder",
      templateData: {
        name: opts.name || email.split("@")[0],
        eventTitle: opts.eventTitle,
        eventDate: opts.eventDate,
        eventTime: opts.eventTime,
        eventLocation: opts.eventLocation,
        eventUrl: opts.eventUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendSubscriptionReceiptEmail(
    email: string,
    opts: {
      name?: string;
      plan?: string;
      amount?: string;
      paidDate?: string;
      txRef?: string;
    } = {},
  ) {
    this.logger.info("Sending subscription receipt email", {
      email,
      plan: opts.plan,
    });

    await this.resendService.sendEmail({
      to: email,
      template: "subscription-receipt",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        amount: opts.amount,
        paidDate: opts.paidDate,
        txRef: opts.txRef,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendTrialStartedEmail(
    email: string,
    opts: {
      name?: string;
      plan?: string;
      trialEndDate?: string;
      upgradeUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending trial started email", { email, plan: opts.plan });

    await this.resendService.sendEmail({
      to: email,
      template: "subscription-trial-started",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        trialEndDate: opts.trialEndDate,
        upgradeUrl: opts.upgradeUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendSubscriptionCancelledEmail(
    email: string,
    opts: { name?: string; plan?: string; upgradeUrl?: string } = {},
  ) {
    this.logger.info("Sending subscription cancelled email", {
      email,
      plan: opts.plan,
    });

    await this.resendService.sendEmail({
      to: email,
      template: "subscription-cancelled",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        upgradeUrl: opts.upgradeUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendPaymentFailedEmail(
    email: string,
    opts: {
      name?: string;
      plan?: string;
      amount?: string;
      retryUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending payment failed email", {
      email,
      plan: opts.plan,
    });

    await this.resendService.sendEmail({
      to: email,
      template: "payment-failed",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        amount: opts.amount,
        retryUrl: opts.retryUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendSubscriptionExpiredEmail(
    email: string,
    opts: {
      name?: string;
      plan?: string;
      upgradedPlan?: string;
      expiredDate?: string;
      upgradeUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending subscription expired email", {
      email,
      plan: opts.plan,
    });

    await this.resendService.sendEmail({
      to: email,
      template: "subscription-expired",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        expiredDate: opts.expiredDate,
        upgradeUrl: opts.upgradeUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendSubscriptionRenewalReminderEmail(
    email: string,
    opts: {
      name?: string;
      plan?: string;
      renewalDate?: string;
      manageUrl?: string;
    } = {},
  ) {
    this.logger.info("Sending subscription renewal reminder email", {
      email,
      plan: opts.plan,
    });

    await this.resendService.sendEmail({
      to: email,
      template: "subscription-renewal-reminder",
      templateData: {
        name: opts.name || email.split("@")[0],
        plan: opts.plan,
        renewalDate: opts.renewalDate,
        manageUrl: opts.manageUrl,
        appName: "Wokka",
        year: new Date().getFullYear(),
      },
    });
  }
}
