/**
 * Prisma Client 싱글톤 인스턴스
 *
 * Next.js Hot Reload에서 다중 인스턴스 생성 방지
 * - 개발 환경: globalThis에 캐싱
 * - 프로덕션: 단일 인스턴스
 *
 * @see https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help
 */
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import path from "path";

/**
 * globalThis에 prisma 인스턴스 타입 확장
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * SQLite 데이터베이스 URL 결정
 * - DATABASE_URL 환경변수가 있으면 사용
 * - 없으면 기본 경로 사용 (prisma/dev.db)
 */
function getDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl) {
    // 이미 file: 프로토콜이 있으면 그대로 사용
    if (envUrl.startsWith("file:")) {
      return envUrl;
    }
    return `file:${envUrl}`;
  }
  const dbPath = path.resolve(process.cwd(), "prisma/dev.db");
  return `file:${dbPath}`;
}

/**
 * Prisma 7 - better-sqlite3 adapter 설정
 */
const adapter = new PrismaBetterSqlite3({ url: getDatabaseUrl() });

/**
 * Prisma Client 싱글톤 인스턴스
 *
 * 개발 환경에서 Hot Reload 시 새 인스턴스 생성 방지
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
