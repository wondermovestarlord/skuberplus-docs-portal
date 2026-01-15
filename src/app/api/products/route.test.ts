/**
 * GET /api/products API 테스트
 *
 * TASK-026 Acceptance Criteria:
 * - AC1: 모든 Product 조회
 * - AC2: slug, name 필드 포함
 * - AC3: order 기준 정렬
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "./route";
import { prisma } from "@/lib/prisma";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: vi.fn(),
    },
  },
}));

describe("GET /api/products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 모든 Product 조회", () => {
    it("제품 목록을 성공적으로 조회해야 한다", async () => {
      const mockProducts = [
        {
          id: "1",
          name: "Skuber+ Client",
          slug: "skuber-plus",
          description: "쿠버네티스 클라이언트",
          icon: "🚀",
          order: 0,
        },
        {
          id: "2",
          name: "옵저버빌리티",
          slug: "observability",
          description: "모니터링 솔루션",
          icon: "📊",
          order: 1,
        },
        {
          id: "3",
          name: "옵티마이즈",
          slug: "optimize",
          description: "최적화 솔루션",
          icon: "⚡",
          order: 2,
        },
      ];

      vi.mocked(prisma.product.findMany).mockResolvedValue(mockProducts);

      const response = await GET();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.products).toHaveLength(3);
    });

    it("제품이 없을 때 빈 배열을 반환해야 한다", async () => {
      vi.mocked(prisma.product.findMany).mockResolvedValue([]);

      const response = await GET();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.products).toEqual([]);
    });
  });

  describe("AC2: slug, name 필드 포함", () => {
    it("각 제품에 id, name, slug, description, icon 필드가 포함되어야 한다", async () => {
      const mockProduct = {
        id: "1",
        name: "Skuber+ Client",
        slug: "skuber-plus",
        description: "쿠버네티스 클라이언트",
        icon: "🚀",
        order: 0,
      };

      vi.mocked(prisma.product.findMany).mockResolvedValue([mockProduct]);

      const response = await GET();
      const data = await response.json();

      expect(data.products[0]).toEqual(
        expect.objectContaining({
          id: "1",
          name: "Skuber+ Client",
          slug: "skuber-plus",
          description: "쿠버네티스 클라이언트",
          icon: "🚀",
        })
      );
    });
  });

  describe("AC3: order 기준 정렬", () => {
    it("prisma.product.findMany가 order 기준 정렬로 호출되어야 한다", async () => {
      vi.mocked(prisma.product.findMany).mockResolvedValue([]);

      await GET();

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
          order: true,
        },
        orderBy: {
          order: "asc",
        },
      });
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(prisma.product.findMany).mockRejectedValue(
        new Error("Database error")
      );

      const response = await GET();
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("제품 목록을 불러오는 데 실패했습니다.");
    });
  });
});
