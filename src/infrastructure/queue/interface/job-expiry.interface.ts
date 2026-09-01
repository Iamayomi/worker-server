/**
 * Payload for the periodic job-expiry job. The data is intentionally empty —
 * the processor scans all currently `published` jobs whose `expires_at` has
 * passed and flips them to `expired`. Keeping the payload minimal lets the
 * scheduler run a single job instead of one per job.
 */
export interface JobExpiryJobData {
  triggeredBy?: string;
}
