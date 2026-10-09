const fs = require("fs");
for (const file of [".env.local", ".env"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
const { Queue } = require("bullmq");

const QUEUES = [
  "file-upload",
  "events",
  "analytics",
  "interview-reminders",
  "job-expiry",
  "trial-downgrade",
  "subscription-reminders",
  "job-alert-digest",
  "otp-cleanup",
  "job-fetcher",
];

const url = process.env.REDIS_URL;
const connection = {
  url,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
  ...(url && url.startsWith("rediss://")
    ? { tls: { servername: new URL(url).hostname } }
    : {}),
};

(async () => {
  for (const name of QUEUES) {
    const q = new Queue(name, { connection });
    try {
      const counts = await q.getJobCounts(
        "waiting",
        "active",
        "delayed",
        "failed",
        "completed",
        "paused",
      );
      const workers = await q.getWorkersCount();
      const hasEmailText = counts.waiting + counts.delayed + counts.active;
      console.log(
        `${name.padEnd(24)} waiting=${counts.waiting} active=${counts.active} delayed=${counts.delayed} failed=${counts.failed} completed=${counts.completed} paused=${counts.paused} workers=${workers}`,
      );

      if (name === "events" && counts.delayed > 0) {
        const delayed = await q.getDelayed(0, 50);
        console.log("  --- delayed EVENTS jobs ---");
        for (const job of delayed) {
          console.log(
            `  [${job.id}] ${job.name} processAt=${new Date(job.timestamp + job.delay).toISOString()} delay=${job.delay}ms event=${job.data && job.data.eventName}`,
          );
        }
      }

      if (name === "events" && counts.failed > 0) {
        const failed = await q.getFailed(0, 50);
        console.log("  --- failed EVENTS jobs ---");
        for (const job of failed) {
          console.log(
            `  [${job.id}] ${job.name} event=${job.data && job.data.eventName} reason=${job.failedReason}`,
          );
        }
      }
    } catch (err) {
      console.log(`${name.padEnd(24)} ERROR ${err.message}`);
    } finally {
      await q.close();
    }
  }
  process.exit(0);
})().catch((e) => {
  console.error("queue-check failed:", e);
  process.exit(1);
});
