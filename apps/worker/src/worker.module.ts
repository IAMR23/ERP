import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ImageProcessor } from "./workers/image.processor";

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? "localhost",
        port: Number(process.env.REDIS_PORT ?? 6379)
      }
    }),
    BullModule.registerQueue({ name: "images" }, { name: "storage-cleanup" })
  ],
  providers: [ImageProcessor]
})
export class WorkerModule {}
