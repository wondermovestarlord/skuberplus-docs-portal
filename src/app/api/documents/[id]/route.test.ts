/**
 * GET /api/documents/[id] API 테스트
 *
 * TASK-028 Acceptance Criteria:
 * - AC1: ID로 단일 문서 조회
 * - AC2: content, title, slug 포함
 * - AC3: 존재하지 않으면 404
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
      findUnique: vi.fn(),
    },
  },
}));

/**
 * 요청 컨텍스트 생성 헬퍼
 */
function createContext(id: string) {
  return {
    params: Promise.resolve({ id }),
  };
}

describe("GET /api/documents/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: ID로 단일 문서 조회", () => {
    it("문서 ID로 문서를 조회해야 한다", async () => {
      const mockDocument = {
        id: "doc-1",
        title: "시작하기",
        slug: "getting-started",
        content: "# 시작하기\n\n환영합니다!",
        isFolder: false,
        isPublished: true,
        createdAt: new Date("2026-01-15"),
        updatedAt: new Date("2026-01-15"),
        product: { slug: "skuber-plus", name: "Skuber+ Client" },
        creator: { name: "관리자" },
        updater: { name: "관리자" },
      };

      vi.mocked(prisma.document.findUnique).mockResolvedValue(mockDocument);

      const request = new NextRequest(
        new URL("http://localhost:3000/api/documents/doc-1")
      );
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(prisma.document.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "doc-1" },
        })
      );
    });
  });

  describe("AC2: content, title, slug 포함", () => {
    it("문서에 필수 필드가 포함되어야 한다", async () => {
      const mockDocument = {
        id: "doc-1",
        title: "시작하기",
        slug: "getting-started",
        content: "# 시작하기\n\n환영합니다!",
        isFolder: false,
        isPublished: true,
        createdAt: new Date("2026-01-15"),
        updatedAt: new Date("2026-01-15"),
        product: { slug: "skuber-plus", name: "Skuber+ Client" },
        creator: { name: "관리자" },
        updater: { name: "관리자" },
      };

      vi.mocked(prisma.document.findUnique).mockResolvedValue(mockDocument);

      const request = new NextRequest(
        new URL("http://localhost:3000/api/documents/doc-1")
      );
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(data.document).toEqual(
        expect.objectContaining({
          id: "doc-1",
          title: "시작하기",
          slug: "getting-started",
          content: "# 시작하기\n\n환영합니다!",
        })
      );
    });

    it("관련 제품 정보가 포함되어야 한다", async () => {
      const mockDocument = {
        id: "doc-1",
        title: "시작하기",
        slug: "getting-started",
        content: "# 시작하기",
        isFolder: false,
        isPublished: true,
        createdAt: new Date("2026-01-15"),
        updatedAt: new Date("2026-01-15"),
        product: { slug: "skuber-plus", name: "Skuber+ Client" },
        creator: { name: "관리자" },
        updater: { name: "관리자" },
      };

      vi.mocked(prisma.document.findUnique).mockResolvedValue(mockDocument);

      const request = new NextRequest(
        new URL("http://localhost:3000/api/documents/doc-1")
      );
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(data.document.product).toEqual(
        expect.objectContaining({
          slug: "skuber-plus",
          name: "Skuber+ Client",
        })
      );
    });
  });

  describe("AC3: 존재하지 않으면 404", () => {
    it("문서가 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(prisma.document.findUnique).mockResolvedValue(null);

      const request = new NextRequest(
        new URL("http://localhost:3000/api/documents/not-exist")
      );
      const response = await GET(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(prisma.document.findUnique).mockRejectedValue(
        new Error("Database error")
      );

      const request = new NextRequest(
        new URL("http://localhost:3000/api/documents/doc-1")
      );
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서를 불러오는 데 실패했습니다.");
    });
  });
});
