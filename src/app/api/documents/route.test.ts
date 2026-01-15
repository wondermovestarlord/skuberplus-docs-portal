/**
 * GET /api/documents API 테스트
 *
 * TASK-027 Acceptance Criteria:
 * - AC1: productId 필터링 (쿼리 파라미터)
 * - AC2: 트리 구조로 반환 (children 포함)
 * - AC3: isPublished=true 문서만 조회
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
 * NextRequest mock 생성 헬퍼
 */
function createRequest(url: string): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"));
}

describe("GET /api/documents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: productId 필터링", () => {
    it("productId가 주어지면 해당 제품의 문서만 조회해야 한다", async () => {
      const mockDocuments = [
        {
          id: "doc-1",
          title: "시작하기",
          slug: "getting-started",
          isFolder: false,
          order: 0,
          parentId: null,
          product: { slug: "skuber-plus" },
        },
      ];

      vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments);

      const request = createRequest("/api/documents?productId=product-1");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            productId: "product-1",
          }),
        })
      );
    });

    it("productId가 없으면 400 에러를 반환해야 한다", async () => {
      const request = createRequest("/api/documents");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("productId는 필수입니다.");
    });
  });

  describe("AC2: 트리 구조로 반환", () => {
    it("문서 목록이 트리 구조로 변환되어야 한다", async () => {
      const mockDocuments = [
        {
          id: "folder-1",
          title: "시작하기",
          slug: "getting-started",
          isFolder: true,
          order: 0,
          parentId: null,
          product: { slug: "skuber-plus" },
        },
        {
          id: "doc-1",
          title: "설치 가이드",
          slug: "installation",
          isFolder: false,
          order: 0,
          parentId: "folder-1",
          product: { slug: "skuber-plus" },
        },
        {
          id: "doc-2",
          title: "빠른 시작",
          slug: "quickstart",
          isFolder: false,
          order: 1,
          parentId: "folder-1",
          product: { slug: "skuber-plus" },
        },
      ];

      vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments);

      const request = createRequest("/api/documents?productId=product-1");
      const response = await GET(request);
      const data = await response.json();

      // 루트 레벨에는 폴더만 있어야 함
      expect(data.documents).toHaveLength(1);
      expect(data.documents[0].id).toBe("folder-1");
      // 폴더 안에 children이 있어야 함
      expect(data.documents[0].children).toHaveLength(2);
    });

    it("루트 문서(parentId=null)가 최상위에 위치해야 한다", async () => {
      const mockDocuments = [
        {
          id: "doc-root",
          title: "소개",
          slug: "intro",
          isFolder: false,
          order: 0,
          parentId: null,
          product: { slug: "skuber-plus" },
        },
      ];

      vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments);

      const request = createRequest("/api/documents?productId=product-1");
      const response = await GET(request);
      const data = await response.json();

      expect(data.documents[0].parentId).toBeNull();
    });
  });

  describe("AC3: isPublished=true 문서만 조회", () => {
    it("isPublished=true 조건이 쿼리에 포함되어야 한다", async () => {
      vi.mocked(prisma.document.findMany).mockResolvedValue([]);

      const request = createRequest("/api/documents?productId=product-1");
      await GET(request);

      expect(prisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPublished: true,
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

      const request = createRequest("/api/documents?productId=product-1");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서 목록을 불러오는 데 실패했습니다.");
    });
  });
});
