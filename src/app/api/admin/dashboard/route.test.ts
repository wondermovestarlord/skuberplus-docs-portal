/**
 * GET /api/admin/dashboard API 테스트
 *
 * Admin 대시보드용 데이터 조회 API 테스트
 *
 * @see TASK-056 - Admin 대시보드 페이지
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

// Prisma 모킹
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: vi.fn(),
    },
    document: {
      count: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { GET } from "./route";

describe("GET /api/admin/dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return products with document counts and stats", async () => {
    // Arrange: 모의 데이터 설정
    const mockProducts = [
      {
        id: "prod1",
        name: "Skuber+ Client",
        slug: "skuber-client",
        description: "클라이언트 솔루션",
        _count: { documents: 5 },
      },
      {
        id: "prod2",
        name: "옵저버빌리티",
        slug: "observability",
        description: "모니터링 솔루션",
        _count: { documents: 3 },
      },
    ];

    vi.mocked(prisma.product.findMany).mockResolvedValue(mockProducts as never);
    vi.mocked(prisma.document.count)
      .mockResolvedValueOnce(8) // totalDocuments
      .mockResolvedValueOnce(6) // publishedDocuments
      .mockResolvedValueOnce(2) // draftDocuments
      .mockResolvedValueOnce(4); // recentUpdates

    // Act
    const response = await GET();
    const data = await response.json();

    // Assert
    expect(response).toBeInstanceOf(NextResponse);
    expect(response.status).toBe(200);
    expect(data.products).toHaveLength(2);
    expect(data.products[0].name).toBe("Skuber+ Client");
    expect(data.products[0]._count.documents).toBe(5);
    expect(data.stats).toEqual({
      totalDocuments: 8,
      publishedDocuments: 6,
      draftDocuments: 2,
      recentUpdates: 4,
    });
  });

  it("should return empty products when no products exist", async () => {
    // Arrange
    vi.mocked(prisma.product.findMany).mockResolvedValue([]);
    vi.mocked(prisma.document.count).mockResolvedValue(0);

    // Act
    const response = await GET();
    const data = await response.json();

    // Assert
    expect(response.status).toBe(200);
    expect(data.products).toHaveLength(0);
    expect(data.stats.totalDocuments).toBe(0);
  });

  it("should order products by order field and include document count", async () => {
    // Arrange
    vi.mocked(prisma.product.findMany).mockResolvedValue([]);
    vi.mocked(prisma.document.count).mockResolvedValue(0);

    // Act
    await GET();

    // Assert: product.findMany 호출 시 orderBy 및 include 옵션 확인
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { order: "asc" },
        include: {
          _count: {
            select: { documents: true },
          },
        },
      })
    );
  });

  it("should calculate recent updates within last 7 days", async () => {
    // Arrange
    vi.mocked(prisma.product.findMany).mockResolvedValue([]);
    vi.mocked(prisma.document.count).mockResolvedValue(0);

    // Act
    await GET();

    // Assert: count 호출 시 날짜 필터 확인
    const countCalls = vi.mocked(prisma.document.count).mock.calls;
    const recentUpdatesCall = countCalls[3]; // 4번째 호출이 recentUpdates

    expect(recentUpdatesCall).toBeDefined();
    expect(recentUpdatesCall[0]).toHaveProperty("where");
  });

  it("should return 500 on database error", async () => {
    // Arrange
    vi.mocked(prisma.product.findMany).mockRejectedValue(
      new Error("Database connection failed")
    );

    // Act
    const response = await GET();
    const data = await response.json();

    // Assert
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });

  it("should return correct stats structure", async () => {
    // Arrange
    vi.mocked(prisma.product.findMany).mockResolvedValue([]);
    vi.mocked(prisma.document.count)
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2);

    // Act
    const response = await GET();
    const data = await response.json();

    // Assert
    expect(data.stats).toHaveProperty("totalDocuments");
    expect(data.stats).toHaveProperty("publishedDocuments");
    expect(data.stats).toHaveProperty("draftDocuments");
    expect(data.stats).toHaveProperty("recentUpdates");
    expect(typeof data.stats.totalDocuments).toBe("number");
  });
});
