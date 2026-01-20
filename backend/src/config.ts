import "dotenv/config";

const readRequiredEnv = (key: string): string => {
  const value = process.env[key];
  if (typeof value !== "string") {
    throw new Error(`${key} is required`);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${key} is required`);
  }

  return trimmed;
};

const parsePort = (value: string | undefined): number => {
  if (typeof value !== "string") {
    return 3001;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return 3001;
  }

  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return parsed;
};

export const config = {
  mongoUri: readRequiredEnv("MONGODB_URI"),
  port: parsePort(process.env.PORT),
};
