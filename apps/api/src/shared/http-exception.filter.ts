import type {
  ArgumentsHost,
  ExceptionFilter} from "@nestjs/common";
import {
  Catch,
  HttpException,
  HttpStatus
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (!(exception instanceof HttpException)) {
      console.error(exception);
    }
    const message =
      exception instanceof HttpException
        ? this.extractMessage(exception.getResponse())
        : "Error interno del servidor.";

    response.status(status).json({
      statusCode: status,
      message,
      error: status >= 500 ? "Internal Server Error" : "Request Error",
      path: request.url,
      timestamp: new Date().toISOString()
    });
  }

  private extractMessage(payload: string | object): string {
    if (typeof payload === "string") {
      return payload;
    }
    if ("message" in payload) {
      const value = payload.message;
      return Array.isArray(value) ? value.join(", ") : String(value);
    }
    return "Solicitud invalida.";
  }
}
