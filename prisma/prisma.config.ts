/**
 * Prisma 7 Configuration for Migrations
 *
 * @see https://pris.ly/d/config-datasource
 * @see https://pris.ly/d/prisma7-client-config
 */
import path from "path";
import type { PrismaConfig } from "prisma";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/**
 * 데이터베이스 URL 결정
 * - DATABASE_URL 환경변수가 있으면 사용
 * - 없으면 기본 경로 사용 (./dev.db)
 */
function getDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl) {
    if (envUrl.startsWith("file:")) {
      return envUrl;
    }
    return `file:${envUrl}`;
  }
  return `file:${path.join(__dirname, "dev.db")}`;
}

export default {
  earlyAccess: true,
  schema: "./schema.prisma",

  migrate: {
    adapter: async () => {
      return new PrismaBetterSqlite3({ url: getDatabaseUrl() });
    },
  },
} satisfies PrismaConfig;
