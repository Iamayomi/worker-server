import "reflect-metadata";
import { DataSource } from "typeorm";
import { dataSourceOptions } from "../src/infrastructure/database/database.config";
import { Job } from "../src/infrastructure/database/jobs/job.entity";
import { EmploymentType, WorkPreference, JobStatus, ApplicationType } from "../src/common";

const JSEARCH_API_HOST = process.env.JSEARCH_API_HOST || "jsearch.p.rapidapi.com";
const JSEARCH_API_KEY = process.env.JSEARCH_API_KEY;

interface JSearchJob {
  job_id: string;
  job_title: string;
  job_description: string;
  employer_name: string;
  job_location: string;
  job_posted_at_datetime_utc: string;
  job_apply_link: string;
  job_employment_type: string;
  job_is_remote: boolean;
  job_salary_min?: number;
  job_salary_max?: number;
  job_salary_currency?: string;
  job_required_skills?: string[];
  job_required_experience?: string;
  job_benefits?: string[];
}

interface JSearchResponse {
  status: string;
  data: JSearchJob[];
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
  return isRemote ? WorkPreference.REMOTE : WorkPreference.ONSITE;
}

async function fetchJSearchJobs(
  dataSource: DataSource,
  query: string,
  numPages: number = 1,
): Promise<void> {
  const jobRepo = dataSource.getRepository(Job);
  let inserted = 0;
  let skipped = 0;
  let errors = 0;

  for (let page = 1; page <= numPages; page++) {
    const url = new URL(`https://${JSEARCH_API_HOST}/search`);
    url.searchParams.set("query", query);
    url.searchParams.set("page", String(page));
    url.searchParams.set("date_posted", "week");
    url.searchParams.set("num_pages", "1");

    console.log(`Fetching page ${page} for query "${query}"...`);

    const response = await fetch(url.toString(), {
      headers: {
        "X-RapidAPI-Key": JSEARCH_API_KEY!,
        "X-RapidAPI-Host": JSEARCH_API_HOST,
      },
    });

    if (!response.ok) {
      console.error(`JSearch API error: ${response.status} ${response.statusText}`);
      errors++;
      continue;
    }

    const json: JSearchResponse = await response.json();

    if (json.status !== "success" || !json.data?.length) {
      console.log(`No more results for "${query}"`);
      break;
    }

    for (const job of json.data) {
      try {
        const existing = await jobRepo.findOne({
          where: { source: "jsearch", external_id: job.job_id },
        });

        if (existing) {
          skipped++;
          continue;
        }

        const newJob = jobRepo.create({
          title: job.job_title,
          description: job.job_description || "",
          category: null,
          employment_type: mapEmploymentType(job.job_employment_type),
          work_preference: mapWorkPreference(job.job_is_remote),
          location: job.job_location || "Unknown",
          country: null,
          salary_min: job.job_salary_min,
          salary_max: job.job_salary_max,
          currency: job.job_salary_currency || undefined,
          skills_required: job.job_required_skills || [],
          experience_required: job.job_required_experience || undefined,
          status: JobStatus.OPEN,
          application_type: ApplicationType.EXTERNAL_LINK,
          application_external_url: job.job_apply_link || undefined,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          is_boosted: false,
          source: "jsearch",
          external_id: job.job_id,
          source_url: job.job_apply_link || undefined,
        });

        await jobRepo.save(newJob);
        inserted++;
      } catch (err) {
        console.error(`Failed to insert job ${job.job_id}:`, err);
        errors++;
      }
    }
  }

  console.log(`\nResults for "${query}":`);
  console.log(`  Inserted: ${inserted}`);
  console.log(`  Skipped (duplicates): ${skipped}`);
  console.log(`  Errors: ${errors}`);
}

async function main() {
  if (!JSEARCH_API_KEY) {
    console.error("JSEARCH_API_KEY is not set");
    process.exit(1);
  }

  const dataSource = new DataSource(dataSourceOptions);

  try {
    await dataSource.initialize();
    console.log("Database connected");

    const queries = process.argv.slice(2);
    const searchQueries = queries.length > 0 ? queries : ["software engineer", "product manager", "data analyst"];

    for (const query of searchQueries) {
      await fetchJSearchJobs(dataSource, query, 1);
    }

    console.log("\nJob fetching completed");
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

main().catch((error) => {
  console.error("Job fetching failed:", error);
  process.exit(1);
});
