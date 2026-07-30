import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { EmailTemplateName } from "@/common";
import { ResendService } from "@/infrastructure/resend/resend.service";

@Injectable()
export class EmailHandler {
  private readonly logger = new StructuredLogger(EmailHandler.name);

  constructor(private readonly resendService: ResendService) {}

  async sendWelcomeEmail(email: string, accountType?: string, name?: string) {
    this.logger.info("Sending welcome email", { email, accountType });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.WELCOME,
      templateData: {
        name: name || email.split("@")[0],
        accountType,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendVerificationEmail(email: string, code: string, name?: string) {
    this.logger.info("Sending verification email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.EMAIL_VERIFICATION,
      templateData: {
        code,
        name,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendPasswordResetEmail(email: string, code: string, name?: string) {
    this.logger.info("Sending password reset email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.PASSWORD_RESET,
      templateData: {
        code,
        name,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendApplicationConfirmation(
    email: string,
    name: string,
    jobTitle: string,
    companyName: string,
  ) {
    this.logger.info("Sending application confirmation email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.APPLICATION_CONFIRMATION,
      templateData: {
        name,
        jobTitle,
        companyName,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendInterviewInvitation(
    email: string,
    name: string,
    jobTitle: string,
    companyName: string,
    date: string,
    time: string,
    interviewType: string,
  ) {
    this.logger.info("Sending interview invitation email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.INTERVIEW_INVITATION,
      templateData: {
        name,
        jobTitle,
        companyName,
        date,
        time,
        interviewType,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendOfferLetter(
    email: string,
    name: string,
    jobTitle: string,
    companyName: string,
  ) {
    this.logger.info("Sending offer letter email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.OFFER_LETTER,
      templateData: {
        name,
        jobTitle,
        companyName,
        appName: "Worker",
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
      template: EmailTemplateName.NEW_DEVICE_LOGIN,
      templateData: {
        name: name || email.split("@")[0],
        deviceInfo,
        loginTime: new Date().toLocaleString(),
        ipAddress,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }

  async sendRejectionEmail(
    email: string,
    name: string,
    jobTitle: string,
    companyName: string,
  ) {
    this.logger.info("Sending rejection email", { email });

    await this.resendService.sendEmail({
      to: email,
      template: EmailTemplateName.REJECTION,
      templateData: {
        name,
        jobTitle,
        companyName,
        appName: "Worker",
        year: new Date().getFullYear(),
      },
    });
  }
}
