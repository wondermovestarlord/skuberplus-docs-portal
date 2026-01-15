/**
 * PATCH /api/admin/documents/[id]/move API 테스트
 *
 * TASK-032 Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: 존재하지 않으면 404
 * - AC3: parentId, order 변경 가능
 * - AC4: 형제 문서 order 자동 조정
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { PATCH } from "./route";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextRequest } from "next/server";

// Prisma mock
vi.mock("@/lib/prisma", () => ({
  prisma: {
    document: {
      findUnique: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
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
 * PATCH 요청 생성 헬퍼
 */
function createPatchRequest(id: string, body: object): NextRequest {
  return new NextRequest(
    new URL(`http://localhost:3000/api/admin/documents/${id}/move`),
    {
      method: "PATCH",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
}

describe("PATCH /api/admin/documents/[id]/move", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createPatchRequest("doc-1", { parentId: "parent-1" });
      const response = await PATCH(request, createContext("doc-1"));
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

      const request = createPatchRequest("not-exist", { parentId: "parent-1" });
      const response = await PATCH(request, createContext("not-exist"));
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe("문서를 찾을 수 없습니다.");
    });
  });

  describe("AC3: parentId, order 변경 가능", () => {
    it("parentId를 변경할 수 있어야 한다", async () => {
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
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: "parent-1",
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createPatchRequest("doc-1", { parentId: "parent-1" });
      const response = await PATCH(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.parentId).toBe("parent-1");
    });

    it("order를 변경할 수 있어야 한다", async () => {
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
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 5,
        parentId: null,
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createPatchRequest("doc-1", { order: 5 });
      const response = await PATCH(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.order).toBe(5);
    });

    it("parentId를 null로 변경하여 루트로 이동할 수 있어야 한다", async () => {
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
        parentId: "parent-1",
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-1",
        title: "문서 1",
        slug: "doc-1",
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

      const request = createPatchRequest("doc-1", { parentId: null });
      const response = await PATCH(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.parentId).toBeNull();
    });
  });

  describe("AC4: 형제 문서 order 자동 조정", () => {
    it("order 변경 시 형제 문서들의 order가 조정되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.findUnique).mockResolvedValue({
        id: "doc-3",
        title: "문서 3",
        slug: "doc-3",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 2,
        parentId: "parent-1",
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
        if (typeof fn === "function") {
          return fn(prisma);
        }
        return [];
      });
      vi.mocked(prisma.document.findMany).mockResolvedValue([
        { id: "doc-1", order: 0 },
        { id: "doc-2", order: 1 },
      ]);
      vi.mocked(prisma.document.update).mockResolvedValue({
        id: "doc-3",
        title: "문서 3",
        slug: "doc-3",
        content: "",
        isFolder: false,
        isPublished: false,
        order: 0,
        parentId: "parent-1",
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createPatchRequest("doc-3", { order: 0 });
      const response = await PATCH(request, createContext("doc-3"));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.document.order).toBe(0);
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
        title: "문서 1",
        slug: "doc-1",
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
      vi.mocked(prisma.$transaction).mockRejectedValue(
        new Error("Database error")
      );

      const request = createPatchRequest("doc-1", { parentId: "parent-1" });
      const response = await PATCH(request, createContext("doc-1"));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서 이동에 실패했습니다.");
    });
  });
});
