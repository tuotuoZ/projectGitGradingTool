import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
dotenv.config(); // fallback to local .env

export const env = {
  GITHUB_TOKEN: process.env.GITHUB_TOKEN ?? "",
  DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.db",
  PORT: parseInt(process.env.PORT ?? "3001", 10),
};

if (!env.GITHUB_TOKEN) {
  console.warn("Warning: GITHUB_TOKEN is not set. GitHub API calls will be rate-limited.");
}
