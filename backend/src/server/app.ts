import type { DatabaseSync } from "node:sqlite";
import express from "express";
import type { ErrorRequestHandler, Express } from "express";
import helmet from "helmet";
import type { HealthResponse } from "@grocery-agent/contracts";
import type { ApiErrorResponse } from "@grocery-agent/contracts/error-response";
import { registerInventoryItemRoutes } from "../inventory/inventoryItem.routes.ts";

function clientErrorResponse(
  error: unknown,
): { status: number; body: ApiErrorResponse } | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }
  if (error.type === "entity.parse.failed") {
    return { status: 400, body: { message: "Invalid JSON body" } };
  }
  if (error.type === "entity.too.large") {
    return { status: 413, body: { message: "Request body is too large" } };
  }
  return undefined;
}

export function createApp(
  database: DatabaseSync,
  frontendDirectory?: string,
  reportApiError?: () => void,
): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.get<Record<string, never>, HealthResponse, unknown, Record<string, never>>(
    "/health",
    (_request, response) => {
      response.set("Cache-Control", "no-store").json({ status: "ok" });
    },
  );
  app.use(express.json({ limit: "10kb" }));
  registerInventoryItemRoutes(app, database);
  const sendApiError: ErrorRequestHandler<
    Record<string, never>,
    ApiErrorResponse,
    unknown,
    Record<string, never>
  > = (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }
    const clientError = clientErrorResponse(error);
    if (clientError !== undefined) {
      response.status(clientError.status).json(clientError.body);
      return;
    }
    reportApiError?.();
    response.status(500).json({ message: "Internal server error" });
  };
  app.use(sendApiError);
  if (frontendDirectory !== undefined) {
    app.set("env", "production");
    app.use(express.static(frontendDirectory));
  }
  return app;
}
