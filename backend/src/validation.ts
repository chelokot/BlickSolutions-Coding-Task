import { isValidObjectId } from "mongoose";
import { HttpError } from "./errors";

type UnknownRecord = Record<string, unknown>;

export const requireRecord = (value: unknown, fieldName: string): UnknownRecord => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, `${fieldName} must be an object`);
  }

  return value as UnknownRecord;
};

export const requireString = (value: unknown, fieldName: string): string => {
  if (typeof value !== "string") {
    throw new HttpError(400, `${fieldName} must be a string`);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new HttpError(400, `${fieldName} cannot be empty`);
  }

  return trimmed;
};

export const requireBoolean = (value: unknown, fieldName: string): boolean => {
  if (typeof value !== "boolean") {
    throw new HttpError(400, `${fieldName} must be a boolean`);
  }

  return value;
};

export const requireObjectId = (value: string, fieldName: string): void => {
  if (!isValidObjectId(value)) {
    throw new HttpError(400, `${fieldName} must be a valid ObjectId`);
  }
};

export const parseCreateItemInput = (value: unknown): { name: string } => {
  const payload = requireRecord(value, "body");
  const name = requireString(payload["name"], "name");

  return { name };
};

export const parseUpdateItemInput = (value: unknown): { bought: boolean } => {
  const payload = requireRecord(value, "body");
  const bought = requireBoolean(payload["bought"], "bought");

  return { bought };
};
