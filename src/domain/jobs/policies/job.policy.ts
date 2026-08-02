import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";

@Injectable()
export class JobPolicy {
  canTransition(from: JobStatus, to: JobStatus): boolean {
    const transitions: Record<JobStatus, JobStatus[]> = {
      [JobStatus.DRAFT]: [JobStatus.PUBLISHED, JobStatus.CLOSED],
      [JobStatus.PUBLISHED]: [
        JobStatus.CLOSED,
        JobStatus.FILLED,
        JobStatus.EXPIRED,
      ],
      [JobStatus.CLOSED]: [JobStatus.PUBLISHED, JobStatus.FILLED],
      [JobStatus.FILLED]: [],
      [JobStatus.EXPIRED]: [JobStatus.PUBLISHED],
    };
    return transitions[from]?.includes(to) ?? false;
  }
}
