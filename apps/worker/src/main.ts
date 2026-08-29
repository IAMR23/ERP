import { config } from "dotenv";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { WorkerModule } from "./worker.module";

config({ path: "../../.env" });
config();

async function bootstrap(): Promise<void> {
  await NestFactory.createApplicationContext(WorkerModule);
  console.log("Worker activo");
}

void bootstrap();
