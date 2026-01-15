/**
 * GET /api/admin/documents/[id]/versions API 테스트
 *
 * TASK-033 Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: 문서가 존재하지 않으면 404
 * - AC3: 버전 목록 반환 (최신순)
 * - AC4: 버전 정보에 변경자, 변경일시 포함
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "./route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextRequest } from "next/server";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    document: {
      findUnique: vi.fn(),
    },
    documentVersion: {
      findMany: vi.fn(),
    },
  },
}));

// Auth mock
vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

/**
 * 요청 컨텍스트 생성 헬퍼
 */
function createContext(id: string) {
  return {
    params: Promise.resolve({ id }),
  };
}

/**
 * GET 요청 생성 헬퍼
 */
function createGetRequest(id: string): NextRequest {
  return new NextRequest(
    new URL(`http://localhost:3000/api/admin/documents/${id}/versions`)
  );
}

describe("GET /api/admin/documents/[id]/versions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createGetRequest("doc-1");
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });
  });

  describe("AC2: 문서가 존재하지 않으면 404", () => {
    it("문서가 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue(null);

      const request = createGetRequest("not-exist");
      const response = await GET(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });
  });

  describe("AC3: 버전 목록 반환 (최신순)", () => {
    it("버전 목록을 최신순으로 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        updatedBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.documentVersion.findMany).mockResolvedValue([
        {
          id: "ver-3",
          documentId: "doc-1",
          version: 3,
          title: "문서 1 v3",
          content: "최신 내용",
          updatedBy: "user-1",
          createdAt: new Date("2026-01-15T12:00:00Z"),
        },
        {
          id: "ver-2",
          documentId: "doc-1",
          version: 2,
          title: "문서 1 v2",
          content: "중간 내용",
          updatedBy: "user-2",
          createdAt: new Date("2026-01-14T12:00:00Z"),
        },
        {
          id: "ver-1",
          documentId: "doc-1",
          version: 1,
          title: "문서 1 v1",
          content: "초기 내용",
          updatedBy: "user-1",
          createdAt: new Date("2026-01-13T12:00:00Z"),
        },
      ]);

      const request = createGetRequest("doc-1");
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions).toHaveLength(3);
      expect(data.versions[0].version).toBe(3);
      expect(data.versions[2].version).toBe(1);
    });

    it("버전이 없으면 빈 배열을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        updatedBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.documentVersion.findMany).mockResolvedValue([]);

      const request = createGetRequest("doc-1");
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions).toEqual([]);
    });
  });

  describe("AC4: 버전 정보에 변경자, 변경일시 포함", () => {
    it("버전 정보에 필수 필드가 포함되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        updatedBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.documentVersion.findMany).mockResolvedValue([
        {
          id: "ver-1",
          documentId: "doc-1",
          version: 1,
          title: "문서 1",
          content: "내용",
          updatedBy: "user-1",
          createdAt: new Date("2026-01-15T12:00:00Z"),
          updater: { name: "관리자" },
        },
      ]);

      const request = createGetRequest("doc-1");
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions[0]).toHaveProperty("id");
      expect(data.versions[0]).toHaveProperty("version");
      expect(data.versions[0]).toHaveProperty("title");
      expect(data.versions[0]).toHaveProperty("createdAt");
      expect(data.versions[0]).toHaveProperty("updatedBy");
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockRejectedValue(
        new Error("Database error")
      );

      const request = createGetRequest("doc-1");
      const response = await GET(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("버전 히스토리를 불러오는 데 실패했습니다.");
    });
  });
});
