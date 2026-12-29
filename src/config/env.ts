import "dotenv/config";

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
}

const rawPort = requireEnv("PORT");
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error("Environment variable PORT must be a valid positive integer");
}

export const env = {
  PORT: port,
  CLIENT_URL: requireEnv("CLIENT_URL"),
  MONGODB_URI: requireEnv("MONGODB_URI"),
  NODE_ENV: process.env.NODE_ENV ?? "development",
} as const;
