import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, it, beforeAll, afterAll } from "vitest";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [HealthController] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("responde al healthcheck con Supertest", async () => {
    await request(app.getHttpServer()).get("/api/v1/health").expect(200).expect({ status: "ok" });
  });
});
