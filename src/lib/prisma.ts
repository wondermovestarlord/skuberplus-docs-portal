/**
 * Prisma Client 싱글톤 유틸리티
 *
 * 개발 환경에서 HMR(Hot Module Replacement) 시
 * 매번 새 PrismaClient 인스턴스가 생성되는 것을 방지
 *
 * Prisma 7 + SQLite는 better-sqlite3 driver adapter 사용
 *
 * @see https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help
 * @see TASK-025 - Prisma Client 유틸리티
 */
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

/**
 * globalThis 타입 확장
 * 개발 환경에서 HMR 간 인스턴스 유지를 위해 사용
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * SQLite 데이터베이스 파일 경로 결정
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
  return `file:${path.join(process.cwd(), "prisma", "dev.db")}`;
}

const dbUrl = getDatabaseUrl();

/**
 * better-sqlite3 adapter factory 생성
 * Prisma 7에서는 URL을 직접 받는 factory 방식 사용
 */
function createSqliteAdapter() {
  return new PrismaBetterSqlite3({ url: dbUrl });
}

/**
 * Prisma Client 싱글톤 인스턴스
 *
 * - 개발 환경: globalThis에 캐시하여 HMR 시 재연결 방지
 * - 프로덕션 환경: 새 인스턴스 생성 (서버리스 환경 고려)
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: createSqliteAdapter(),
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

// 개발 환경에서 globalThis에 캐시
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * db 별칭 (편의성)
 *
 * @example
 * import { db } from "@/lib/prisma";
 * const users = await db.user.findMany();
 */
export const db = prisma;
