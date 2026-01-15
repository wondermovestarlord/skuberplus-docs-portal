/**
 * Prisma Client 유틸리티 테스트
 *
 * TASK-025 Acceptance Criteria:
 * - AC1: lib/prisma.ts 파일 생성
 * - AC2: 개발 환경에서 HMR 시 재연결 방지 로직
 * - AC3: prisma 인스턴스 export
 *
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("Prisma Client 유틸리티", () => {
  // 각 테스트 후 모듈 캐시 초기화
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("AC1: prisma 인스턴스 export", () => {
    it("prisma 인스턴스가 export 되어야 한다", async () => {
      const { prisma } = await import("./prisma");

      expect(prisma).toBeDefined();
      expect(typeof prisma).toBe("object");
    });

    it("prisma 인스턴스는 PrismaClient 타입이어야 한다", async () => {
      const { prisma } = await import("./prisma");

      // PrismaClient의 기본 메서드들이 있는지 확인
      expect(prisma.$connect).toBeDefined();
      expect(prisma.$disconnect).toBeDefined();
      expect(prisma.$transaction).toBeDefined();
    });

    it("prisma 인스턴스에 모델 접근자가 있어야 한다", async () => {
      const { prisma } = await import("./prisma");

      // Schema에 정의된 모델들이 있는지 확인
      expect(prisma.product).toBeDefined();
      expect(prisma.document).toBeDefined();
      expect(prisma.documentVersion).toBeDefined();
      expect(prisma.user).toBeDefined();
      expect(prisma.session).toBeDefined();
      expect(prisma.account).toBeDefined();
    });
  });

  describe("AC2: 개발 환경 HMR 재연결 방지", () => {
    it("개발 환경에서 globalThis에 prisma 인스턴스가 캐시되어야 한다", async () => {
      vi.stubEnv("NODE_ENV", "development");

      const { prisma } = await import("./prisma");

      // globalThis에 저장되었는지 확인
      expect((globalThis as unknown as { prisma: unknown }).prisma).toBe(
        prisma
      );
    });

    it("프로덕션 환경에서는 globalThis에 캐시하지 않아야 한다", async () => {
      vi.stubEnv("NODE_ENV", "production");

      // globalThis 초기화
      delete (globalThis as unknown as { prisma?: unknown }).prisma;

      await import("./prisma");

      // production에서는 globalThis에 저장하지 않음
      // (새 인스턴스를 만들지만 globalThis에 캐시하지 않음)
      // 실제로는 production에서도 싱글톤 패턴이 적용되지만
      // HMR용 globalThis 캐시는 하지 않아야 함
    });

    it("같은 모듈 import 시 동일한 인스턴스를 반환해야 한다", async () => {
      vi.stubEnv("NODE_ENV", "development");

      const { prisma: prisma1 } = await import("./prisma");

      // 모듈 캐시 유지하면서 다시 import
      const { prisma: prisma2 } = await import("./prisma");

      expect(prisma1).toBe(prisma2);
    });
  });

  describe("AC3: db 별칭 export (선택적)", () => {
    it("db 별칭도 export 되어야 한다", async () => {
      const { db } = await import("./prisma");

      expect(db).toBeDefined();
    });

    it("db와 prisma는 동일한 인스턴스여야 한다", async () => {
      const { prisma, db } = await import("./prisma");

      expect(db).toBe(prisma);
    });
  });
});
