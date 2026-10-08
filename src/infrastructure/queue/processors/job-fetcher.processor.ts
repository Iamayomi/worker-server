import { Processor } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import {
  QueueName,
  EmploymentType,
  WorkPreference,
  JobStatus,
  ApplicationType,
} from "@/common";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { FetchExternalJobsData } from "../interface/job-fetcher.interface";
import { BaseQueueProcessor } from "../base-queue.processor";

interface JobsPipeJob {
  id: string;
  job_title: string;
  description?: string;
  company: string;
  location: string;
  country_code?: string;
  remote?: boolean;
  employment_statuses?: string[];
  min_annual_salary?: number;
  max_annual_salary?: number;
  salary_currency?: string;
  technology_slugs?: string[];
  url: string;
}

interface JobsPipeResponse {
  data: JobsPipeJob[];
}

function mapEmploymentType(type: string): EmploymentType {
  const t = type?.toUpperCase() || "";
  if (t.includes("FULL")) return EmploymentType.FULL_TIME;
  if (t.includes("PART")) return EmploymentType.PART_TIME;
  if (t.includes("CONTRACT")) return EmploymentType.CONTRACT;
  if (t.includes("INTERN")) return EmploymentType.INTERNSHIP;
  return EmploymentType.FULL_TIME;
}

function mapWorkPreference(isRemote: boolean): WorkPreference {
  return isRemote ? WorkPreference.REMOTE : WorkPreference.ON_SITE;
}

@Processor(QueueName.JOB_FETCHER)
export class JobFetcherProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(JobFetcherProcessor.name);

  constructor(private readonly jobRepo: JobRepository) {
    super();
  }

  async process(job: Job<FetchExternalJobsData>): Promise<void> {
    const queries = job.data?.queries ?? [
      "software engineer",
      "product manager",
      "data analyst",
      "nurse",
      "accountant",
      "marketing manager",
      "customer service",
      "sales representative",
      "teacher",
      "project manager",
      "graphic designer",
      "human resources",
      "financial analyst",
      "operations manager",
      "business development",
    ];

    let totalInserted = 0;
    let totalSkipped = 0;
    let totalErrors = 0;

    for (const query of queries) {
      const result = await this.fetchJobsPipe(query);
      totalInserted += result.inserted;
      totalSkipped += result.skipped;
      totalErrors += result.errors;
    }

    this.logger.info("External job fetch completed", {
      jobId: job.id,
      inserted: totalInserted,
      skipped: totalSkipped,
      errors: totalErrors,
    });
  }

  private async fetchJobsPipe(
    query: string,
  ): Promise<{ inserted: number; skipped: number; errors: number }> {
    let inserted = 0;
    let skipped = 0;
    let errors = 0;

    const apiKey = process.env.JOBSPIPE_API_KEY;
    if (!apiKey) {
      this.logger.warn("JobsPipe skipped — JOBSPIPE_API_KEY not set", {
        query,
      });
      return { inserted, skipped, errors };
    }

    try {
      const response = await fetch("https://api.jobspipe.dev/v1/jobs/search", {
        signal: AbortSignal.timeout(15_000),
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          job_title_or: [query],
          posted_at_gte: new Date(
            Date.now() - 7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
          limit: 20,
        }),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        this.logger.error("JobsPipe API error", {
          status: response.status,
          body: body.slice(0, 200),
          query,
        });
        errors++;
        return { inserted, skipped, errors };
      }

      const json: JobsPipeResponse = await response.json();
      if (!json.data?.length) {
        return { inserted, skipped, errors };
      }

      for (const j of json.data) {
        try {
          const existing = await this.jobRepo.findBySourceAndExternalId(
            "jobspipe",
            j.id,
          );
          if (existing) {
            skipped++;
            continue;
          }

          await this.jobRepo.saveExternalJob({
            title: j.job_title,
            description: j.description || "",
            company_name: j.company || undefined,
            employment_type: mapEmploymentType(j.employment_statuses?.[0] || ""),
            work_preference: mapWorkPreference(j.remote ?? false),
            location: j.location || "Unknown",
            country: j.country_code,
            salary_min: j.min_annual_salary,
            salary_max: j.max_annual_salary,
            currency: j.salary_currency || undefined,
            skills_required: j.technology_slugs || [],
            status: JobStatus.PUBLISHED,
            application_type: ApplicationType.EXTERNAL_LINK,
            application_external_url: j.url || undefined,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            source: "jobspipe",
            external_id: j.id,
            source_url: j.url || undefined,
          });
          inserted++;
        } catch (err) {
          errors++;
        }
      }
    } catch (err) {
      this.logger.error("JobsPipe fetch failed", {
        query,
        error: err instanceof Error ? err.message : "Unknown",
      });
      errors++;
    }

    return { inserted, skipped, errors };
  }
}
