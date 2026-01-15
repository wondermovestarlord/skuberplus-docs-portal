/**
 * PUT/DELETE /api/admin/documents/[id] API 테스트
 *
 * TASK-030 (PUT) Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: 존재하지 않으면 404
 * - AC3: 문서 업데이트 후 반환
 *
 * TASK-031 (DELETE) Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: 존재하지 않으면 404
 * - AC3: 문서 삭제 및 성공 응답
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { PUT, DELETE } from "./route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextRequest } from "next/server";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    document: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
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
 * PUT 요청 생성 헬퍼
 */
function createPutRequest(id: string, body: object): NextRequest {
  return new NextRequest(
    new URL(`http://localhost:3000/api/admin/documents/${id}`),
    {
      method: "PUT",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
}

/**
 * DELETE 요청 생성 헬퍼
 */
function createDeleteRequest(id: string): NextRequest {
  return new NextRequest(
    new URL(`http://localhost:3000/api/admin/documents/${id}`),
    {
      method: "DELETE",
    }
  );
}

// ============================================================================
// PUT /api/admin/documents/[id] 테스트
// ============================================================================

describe("PUT /api/admin/documents/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createPutRequest("doc-1", { title: "수정된 제목" });
      const response = await PUT(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });
  });

  describe("AC2: 존재하지 않으면 404", () => {
    it("문서가 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue(null);

      const request = createPutRequest("not-exist", { title: "수정된 제목" });
      const response = await PUT(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });
  });

  describe("AC3: 문서 업데이트 후 반환", () => {
    it("문서가 업데이트되고 반환되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "원본 제목",
        slug: "original-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "수정된 제목",
        slug: "original-slug",
        content: "새 내용",
        isFolder: false,
        isPublished: true,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createPutRequest("doc-1", {
        title: "수정된 제목",
        content: "새 내용",
        isPublished: true,
      });
      const response = await PUT(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.title).toBe("수정된 제목");
    });

    it("updatedBy가 현재 사용자로 설정되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-2", email: "editor@test.com", role: "EDITOR" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "원본 제목",
        slug: "original-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "수정된 제목",
        slug: "original-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-2",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createPutRequest("doc-1", { title: "수정된 제목" });
      await PUT(request, createContext("doc-1"));

      expect(prisma.document.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            updatedBy: "user-2",
          }),
        })
      );
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "원본 제목",
        slug: "original-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.document.update).mockRejectedValue(
        new Error("Database error")
      );

      const request = createPutRequest("doc-1", { title: "수정된 제목" });
      const response = await PUT(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서 수정에 실패했습니다.");
    });
  });
});

// ============================================================================
// DELETE /api/admin/documents/[id] 테스트
// ============================================================================

describe("DELETE /api/admin/documents/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createDeleteRequest("doc-1");
      const response = await DELETE(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });
  });

  describe("AC2: 존재하지 않으면 404", () => {
    it("문서가 존재하지 않으면 404를 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue(null);

      const request = createDeleteRequest("not-exist");
      const response = await DELETE(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });
  });

  describe("AC3: 문서 삭제 및 성공 응답", () => {
    it("문서가 삭제되고 성공 응답이 반환되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "삭제할 문서",
        slug: "doc-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.document.delete).mockResolvedValue({
        id: "doc-1",
        title: "삭제할 문서",
        slug: "doc-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createDeleteRequest("doc-1");
      const response = await DELETE(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe("문서가 삭제되었습니다.");
    });
  });

  describe("에러 처리", () => {
    it("데이터베이스 에러 시 500 응답을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-1",
        title: "삭제할 문서",
        slug: "doc-slug",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.document.delete).mockRejectedValue(
        new Error("Database error")
      );

      const request = createDeleteRequest("doc-1");
      const response = await DELETE(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서 삭제에 실패했습니다.");
    });
  });
});
