import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResendService } from "@/infrastructure/resend/resend.service";
import {
  JobDigestItem,
  JobRepository,
} from "@/infrastructure/database/jobs/job.repository";
import { JobAlertSubscriptionRepository } from "@/infrastructure/database/job-alerts/job-alert-subscription.repository";
import { JobAlertDigestData } from "../interface/job-alert-subscription.interface";

const DIGEST_WINDOW_DAYS = 1;
const MAX_JOBS = 10;

@Injectable()
export class SendJobAlertDigestUseCase {
  private readonly logger = new StructuredLogger(
    SendJobAlertDigestUseCase.name,
  );
  private readonly frontendUrl: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly subscriptionRepo: JobAlertSubscriptionRepository,
    private readonly jobRepo: JobRepository,
    private readonly resendService: ResendService,
  ) {
    this.frontendUrl = this.configService.get("app", {
      infer: true,
    }).frontend_url;
  }

  async execute(): Promise<IApiResponse<JobAlertDigestData>> {
    try {
      const emails = await this.subscriptionRepo.findActiveEmails();
      const jobs = await this.jobRepo.findRecentPublished(
        MAX_JOBS,
        DIGEST_WINDOW_DAYS,
      );

      if (emails.length === 0) {
        return ResponseBuilder.success(
          { attempted: 0, sent: 0, failed: 0 },
          "No active job alert subscribers",
        );
      }

      if (jobs.length === 0) {
        return ResponseBuilder.success(
          { attempted: 0, sent: 0, failed: 0 },
          "No new jobs published today",
        );
      }

      const results = await Promise.all(
        emails.map(async (email) => {
          try {
            const unsubscribeUrl = `${this.frontendUrl}/unsubscribe?email=${encodeURIComponent(
              email,
            )}`;
            const html = this.buildHtml(email, jobs, unsubscribeUrl);

            const response = await this.resendService.sendEmail({
              to: email,
              subject: `New roles today (${jobs.length} jobs)`,
              html,
              headers: {
                "List-Unsubscribe": `<${unsubscribeUrl}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            });

            return response.success;
          } catch (error) {
            this.logger.error("Job alert digest failed for subscriber", error, {
              email,
            });
            return false;
          }
        }),
      );

      const sent = results.filter(Boolean).length;
      const failed = results.length - sent;

      this.logger.info("Daily job alert digest run completed", {
        attempted: emails.length,
        sent,
        failed,
        jobs: jobs.length,
      });

      return ResponseBuilder.success(
        { attempted: emails.length, sent, failed },
        "Daily job alert digest sent",
      );
    } catch (error) {
      this.logger.error("Send daily job alert digest failed", error);
      return ResponseBuilder.internalError(
        "Failed to send daily job alert digest",
      );
    }
  }

  private buildHtml(
    email: string,
    jobs: JobDigestItem[],
    unsubscribeUrl: string,
  ): string {
    const name = this.greetingName(email);
    const rows = jobs.map(job => this.renderJobRow(job)).join("\n");

    const salaryNote =
      jobs.length >= MAX_JOBS
        ? `<p style="color:#71717a;font-size:13px;margin:16px 0 0;">Showing the ${MAX_JOBS} most recent roles.</p>`
        : "";

    return `
      <div style="font-family:Arial,sans-serif;color:#18181b;line-height:1.6;">
        <p>Hi ${name},</p>
        <p>Here is a roundup of the newest roles published on Wokka today.</p>
        ${rows}
        ${salaryNote}
        <p style="margin:24px 0 0;">
          <a href="${this.frontendUrl}/jobs" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:600;">Browse all jobs</a>
        </p>
        <p style="color:#71717a;font-size:12px;margin:24px 0 0;">
          You are receiving this because you subscribed to job alerts on Wokka.
          <a href="${unsubscribeUrl}" style="color:#71717a;">Unsubscribe</a>.
        </p>
      </div>`;
  }

  private renderJobRow(job: JobDigestItem): string {
    const salary = this.formatSalary(job);
    return `
      <div style="border:1px solid #e4e4e7;border-radius:6px;padding:12px 16px;margin:12px 0;">
        <p style="margin:0;font-size:15px;font-weight:600;">${this.escape(
          job.title,
        )}</p>
        <p style="margin:4px 0 0;color:#52525b;font-size:13px;">${this.escape(
          job.companyName,
        )} · ${this.escape(this.jobLocation(job))}</p>
        ${salary ? `<p style="margin:4px 0 0;color:#52525b;font-size:13px;">${salary}</p>` : ""}
      </div>`;
  }

  private greetingName(email: string): string {
    const local = email.split("@")[0].split(/[._-]/)[0].slice(0, 20);
    if (!local) return "there";
    const capitalized = local.charAt(0).toUpperCase() + local.slice(1);
    return this.escape(capitalized) || "there";
  }

  private jobLocation(job: JobDigestItem): string {
    return [job.location, job.country].filter(Boolean).join(", ");
  }

  private formatSalary(job: JobDigestItem): string {
    if (job.salaryMin == null && job.salaryMax == null) return "";
    const format = (value: number) => value.toLocaleString("en-US");
    const currency = job.currency ? `${job.currency} ` : "";
    if (job.salaryMin != null && job.salaryMax != null) {
      return `${currency}${format(job.salaryMin)} – ${format(job.salaryMax)}`;
    }
    return `${currency}${format(job.salaryMin ?? job.salaryMax)}`;
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
}
