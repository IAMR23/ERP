import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";

@Processor("images")
export class ImageProcessor extends WorkerHost {
  async process(job: Job): Promise<{ ok: true; jobId: string }> {
    console.log(`Procesando imagen ${job.id}: ${job.name}`);
    return { ok: true, jobId: String(job.id) };
  }
}
