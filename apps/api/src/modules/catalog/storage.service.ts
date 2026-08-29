import { BadRequestException, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Client } from "minio";
import { fileTypeFromBuffer } from "file-type";
import { imageSize } from "image-size";

const allowedImageMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const;

function isAllowedImageMimeType(value: string): boolean {
  return allowedImageMimeTypes.includes(value as (typeof allowedImageMimeTypes)[number]);
}

@Injectable()
export class StorageService {
  private readonly client = new Client({
    endPoint: process.env.S3_ENDPOINT ?? "localhost",
    port: Number(process.env.S3_PORT ?? 9000),
    useSSL: process.env.S3_USE_SSL === "true",
    accessKey: process.env.S3_ACCESS_KEY ?? "minioadmin",
    secretKey: process.env.S3_SECRET_KEY ?? "minioadmin123"
  });

  private readonly bucket = process.env.S3_BUCKET ?? "pos-assets";
  private readonly maxBytes = Number(process.env.MAX_IMAGE_BYTES ?? 1.5 * 1024 * 1024);

  private async ensureBucket(): Promise<void> {
    const exists = await this.client.bucketExists(this.bucket).catch(() => false);
    if (!exists) {
      await this.client.makeBucket(this.bucket);
    }
  }

  async validateAndPutImage(input: {
    tenantId: string;
    catalogItemId: string;
    originalName: string;
    buffer: Buffer;
  }): Promise<{
    objectKey: string;
    mimeType: string;
    sizeBytes: number;
    width: number;
    height: number;
    originalFileName: string;
  }> {
    if (input.buffer.byteLength > this.maxBytes) {
      throw new BadRequestException("La imagen supera el tamano maximo permitido.");
    }
    const detected = await fileTypeFromBuffer(input.buffer);
    if (!detected || !isAllowedImageMimeType(detected.mime)) {
      throw new BadRequestException(`Formato invalido. Permitidos: ${allowedImageMimeTypes.join(", ")}`);
    }
    const dimensions = imageSize(input.buffer);
    if (!dimensions.width || !dimensions.height) {
      throw new BadRequestException("No se pudieron leer las dimensiones de la imagen.");
    }
    const extension = detected.ext === "jpg" ? "jpeg" : detected.ext;
    const objectKey = `${input.tenantId}/catalog-items/${input.catalogItemId}/${randomUUID()}.${extension}`;
    await this.ensureBucket();
    await this.client.putObject(this.bucket, objectKey, input.buffer, input.buffer.byteLength, {
      "Content-Type": detected.mime,
      "X-Original-Name": input.originalName
    });
    return {
      objectKey,
      mimeType: detected.mime,
      sizeBytes: input.buffer.byteLength,
      width: dimensions.width,
      height: dimensions.height,
      originalFileName: input.originalName
    };
  }

  async presignedGet(objectKey: string): Promise<string> {
    await this.ensureBucket();
    return this.client.presignedGetObject(this.bucket, objectKey, 60 * 10);
  }

  async removeObject(objectKey: string): Promise<void> {
    await this.ensureBucket();
    await this.client.removeObject(this.bucket, objectKey);
  }
}
