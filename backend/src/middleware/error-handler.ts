import type { ErrorRequestHandler } from "express";
import { HttpError } from "../errors";

const isJsonParseError = (error: unknown): boolean => {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  if (typeof error !== "object" || error === null) {
    return false;
  }

  if (!("status" in error)) {
    return false;
  }

  const statusValue = (error as { status?: number }).status;
  if (statusValue !== 400) {
    return false;
  }

  return true;
};

const normalizeError = (error: unknown): HttpError => {
  if (error instanceof HttpError) {
    return error;
  }

  if (isJsonParseError(error)) {
    return new HttpError(400, "Invalid JSON");
  }

  return new HttpError(500, "Internal server error");
};

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  const normalized = normalizeError(error);
  response.status(normalized.statusCode).json({ message: normalized.message });
};
