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
        appName: "Worker Server",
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
        appName: "Worker Server",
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
        appName: "Worker Server",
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
        appName: "Worker Server",
        year: new Date().getFullYear(),
      },
    });
  }
}
