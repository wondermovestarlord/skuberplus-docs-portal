/**
 * GET /api/search API 테스트
 *
 * TASK-035 Acceptance Criteria:
 * - AC1: 쿼리 파라미터로 검색 (q)
 * - AC2: 제목, 내용에서 검색
 * - AC3: 검색 결과에 제목, 발췌문, 제품 포함
 * - AC4: 빈 쿼리 시 빈 배열 반환
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "./route";
import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    document: {
      findMany: vi.fn(),
    },
  },
}));

/**
 * GET 요청 생성 헬퍼
 */
function createSearchRequest(query?: string, productSlug?: string): NextRequest {
  const url = new URL("http://localhost:3000/api/search");
  if (query) url.searchParams.set("q", query);
  if (productSlug) url.searchParams.set("product", productSlug);
  return new NextRequest(url);
}

describe("GET /api/search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 쿼리 파라미터로 검색", () => {
    it("q 파라미터로 검색어를 전달받아야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([]);

      const request = createSearchRequest("시작하기");
      await GET(request);

      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({
                title: expect.objectContaining({
                  contains: "시작하기",
                }),
              }),
            ]),
          }),
        })
      );
    });
  });

  describe("AC2: 제목, 내용에서 검색", () => {
    it("제목과 내용 모두에서 검색해야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([
        {
          id: "doc-1",
          title: "시작하기 가이드",
          slug: "getting-started",
          content: "이 문서에서는 시작하기에 대해 설명합니다.",
          isFolder: false,
          isPublished: true,
          order: 0,
          parentId: null,
          productId: "product-1",
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
          product: { slug: "skuber-plus", name: "Skuber+ Client" },
        },
      ]);

      const request = createSearchRequest("시작하기");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.results).toHaveLength(1);
      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { title: { contains: "시작하기", mode: "insensitive" } },
              { content: { contains: "시작하기", mode: "insensitive" } },
            ]),
          }),
        })
      );
    });
  });

  describe("AC3: 검색 결과에 제목, 발췌문, 제품 포함", () => {
    it("검색 결과에 필수 필드가 포함되어야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([
        {
          id: "doc-1",
          title: "시작하기 가이드",
          slug: "getting-started",
          content: "이 문서에서는 시스템 설정과 초기 구성 방법에 대해 설명합니다. 시작하기 전에 필요한 준비 사항을 확인하세요.",
          isFolder: false,
          isPublished: true,
          order: 0,
          parentId: null,
          productId: "product-1",
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
          product: { slug: "skuber-plus", name: "Skuber+ Client" },
        },
      ]);

      const request = createSearchRequest("시작하기");
      const response = await GET(request);
      const data = await response.json();

      expect(data.results[0]).toHaveProperty("id");
      expect(data.results[0]).toHaveProperty("title");
      expect(data.results[0]).toHaveProperty("slug");
      expect(data.results[0]).toHaveProperty("excerpt");
      expect(data.results[0]).toHaveProperty("product");
    });

    it("발췌문은 200자 이내로 제한되어야 한다", async () => {
      const longContent = "A".repeat(500);
      vi.mocked(prisma.document.findMany).mockResolvedValue([
        {
          id: "doc-1",
          title: "긴 문서",
          slug: "long-doc",
          content: longContent,
          isFolder: false,
          isPublished: true,
          order: 0,
          parentId: null,
          productId: "product-1",
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
          product: { slug: "skuber-plus", name: "Skuber+ Client" },
        },
      ]);

      const request = createSearchRequest("A");
      const response = await GET(request);
      const data = await response.json();

      expect(data.results[0].excerpt.length).toBeLessThanOrEqual(203); // 200 + "..."
    });
  });

  describe("AC4: 빈 쿼리 시 빈 배열 반환", () => {
    it("q 파라미터가 없으면 빈 배열을 반환해야 한다", async () => {
      const request = createSearchRequest();
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.results).toEqual([]);
      expect(prisma.document.findMany).not.toHaveBeenCalled();
    });

    it("q 파라미터가 빈 문자열이면 빈 배열을 반환해야 한다", async () => {
      const request = createSearchRequest("");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.results).toEqual([]);
    });
  });

  describe("제품 필터링", () => {
    it("product 파라미터로 특정 제품만 검색할 수 있어야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([]);

      const request = createSearchRequest("검색어", "skuber-plus");
      await GET(request);

      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            product: {
              slug: "skuber-plus",
            },
          }),
        })
      );
    });
  });

  describe("공개 문서만 검색", () => {
    it("isPublished가 true인 문서만 검색해야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([]);

      const request = createSearchRequest("검색어");
      await GET(request);

      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPublished: true,
            isFolder: false,
          }),
        })
      );
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockRejectedValue(
        new Error("Database error")
      );

      const request = createSearchRequest("검색어");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("검색에 실패했습니다.");
    });
  });
});
