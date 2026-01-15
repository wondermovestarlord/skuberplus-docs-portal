/**
 * POST /api/admin/documents/[id]/versions/rollback API 테스트
 *
 * TASK-034 Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: 문서/버전이 존재하지 않으면 404
 * - AC3: 지정 버전으로 롤백
 * - AC4: 롤백 시 새 버전 생성
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "./route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextRequest } from "next/server";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    document: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    documentVersion: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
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
 * POST 요청 생성 헬퍼
 */
function createPostRequest(id: string, body: object): NextRequest {
  return new NextRequest(
    new URL(`http://localhost:3000/api/admin/documents/${id}/versions/rollback`),
    {
      method: "POST",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
}

describe("POST /api/admin/documents/[id]/versions/rollback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createPostRequest("doc-1", { versionId: "ver-1" });
      const response = await POST(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });
  });

  describe("AC2: 문서/버전이 존재하지 않으면 404", () => {
    it("문서가 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue(null);

      const request = createPostRequest("not-exist", { versionId: "ver-1" });
      const response = await POST(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });

    it("버전이 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "현재 내용",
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
      vi.mocked(prisma.documentVersion.findUnique).mockResolvedValue(null);

      const request = createPostRequest("doc-1", { versionId: "not-exist" });
      const response = await POST(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("버전을 찾을 수 없습니다.");
    });
  });

  describe("AC3: 지정 버전으로 롤백", () => {
    it("지정된 버전의 내용으로 문서가 업데이트되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "현재 제목",
        slug: "doc-1",
        content: "현재 내용",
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
      vi.mocked(prisma.documentVersion.findUnique).mockResolvedValue({
        id: "ver-1",
        documentId: "doc-1",
        version: 1,
        title: "이전 제목",
        content: "이전 내용",
        updatedBy: "user-1",
        createdAt: new Date("2026-01-13T12:00:00Z"),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.documentVersion.findFirst).mockResolvedValue({
        id: "ver-3",
        version: 3,
      });
      vi.mocked(prisma.documentVersion.create).mockResolvedValue({
        id: "ver-4",
        documentId: "doc-1",
        version: 4,
        title: "이전 제목",
        content: "이전 내용",
        updatedBy: "user-1",
        createdAt: new Date(),
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "이전 제목",
        slug: "doc-1",
        content: "이전 내용",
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

      const request = createPostRequest("doc-1", { versionId: "ver-1" });
      const response = await POST(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.title).toBe("이전 제목");
      expect(data.document.content).toBe("이전 내용");
    });
  });

  describe("AC4: 롤백 시 새 버전 생성", () => {
    it("롤백 시 새 버전이 생성되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "현재 제목",
        slug: "doc-1",
        content: "현재 내용",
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
      vi.mocked(prisma.documentVersion.findUnique).mockResolvedValue({
        id: "ver-1",
        documentId: "doc-1",
        version: 1,
        title: "이전 제목",
        content: "이전 내용",
        updatedBy: "user-1",
        createdAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.documentVersion.findFirst).mockResolvedValue({
        id: "ver-3",
        version: 3,
      });
      vi.mocked(prisma.documentVersion.create).mockResolvedValue({
        id: "ver-4",
        documentId: "doc-1",
        version: 4,
        title: "이전 제목",
        content: "이전 내용",
        updatedBy: "user-1",
        createdAt: new Date(),
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "이전 제목",
        slug: "doc-1",
        content: "이전 내용",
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

      const request = createPostRequest("doc-1", { versionId: "ver-1" });
      await POST(request, createContext("doc-1"));

      expect(prisma.documentVersion.create).toHaveBeenCalled();
    });
  });

  describe("에러 처리", () => {
    it("versionId가 없으면 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const request = createPostRequest("doc-1", {});
      const response = await POST(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("versionId는 필수입니다.");
    });

    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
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
      vi.mocked(prisma.documentVersion.findUnique).mockResolvedValue({
        id: "ver-1",
        documentId: "doc-1",
        version: 1,
        title: "이전 제목",
        content: "이전 내용",
        updatedBy: "user-1",
        createdAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockRejectedValue(
        new Error("Database error")
      );

      const request = createPostRequest("doc-1", { versionId: "ver-1" });
      const response = await POST(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("버전 롤백에 실패했습니다.");
    });
  });
});
