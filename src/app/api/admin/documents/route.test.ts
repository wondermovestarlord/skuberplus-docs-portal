/**
 * POST /api/admin/documents API 테스트
 *
 * TASK-029 Acceptance Criteria:
 * - AC1: 인증 필수 (세션 검증)
 * - AC2: 필수 필드 검증 (title, productId)
 * - AC3: 문서 생성 및 ID 반환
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
      create: vi.fn(),
    },
  },
}));

// Auth mock
vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

/**
 * 요청 생성 헬퍼
 */
function createRequest(body: object): NextRequest {
  return new NextRequest(
    new URL("http://localhost:3000/api/admin/documents"),
    {
      method: "POST",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
}

describe("POST /api/admin/documents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });

    it("인증된 요청은 처리되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.create).mockResolvedValue({
        id: "doc-new",
        title: "새 문서",
        slug: "new-doc",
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

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
      });
      const response = await POST(request);

      expect(response.status).toBe(201);
    });
  });

  describe("AC2: 필수 필드 검증", () => {
    it("title이 없으면 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const request = createRequest({
        productId: "product-1",
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("title은 필수입니다.");
    });

    it("productId가 없으면 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const request = createRequest({
        title: "새 문서",
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("productId는 필수입니다.");
    });
  });

  describe("AC3: 문서 생성 및 ID 반환", () => {
    it("문서가 생성되고 ID가 반환되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.create).mockResolvedValue({
        id: "doc-new",
        title: "새 문서",
        slug: "new-doc",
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

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
        content: "문서 내용",
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.document.id).toBe("doc-new");
    });

    it("slug가 자동 생성되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.create).mockResolvedValue({
        id: "doc-new",
        title: "새 문서",
        slug: "new-doc-123",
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

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
      });
      await POST(request);

      expect(prisma.document.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            slug: expect.any(String),
          }),
        })
      );
    });

    it("선택적 필드가 포함되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });
      vi.mocked(prisma.document.create).mockResolvedValue({
        id: "doc-new",
        title: "새 문서",
        slug: "new-doc",
        content: "문서 내용",
        isFolder: true,
        isPublished: false,
        order: 5,
        parentId: "parent-1",
        productId: "product-1",
        createdBy: "user-1",
        updatedBy: "user-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
        content: "문서 내용",
        isFolder: true,
        parentId: "parent-1",
        order: 5,
      });
      await POST(request);

      expect(prisma.document.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            content: "문서 내용",
            isFolder: true,
            parentId: "parent-1",
            order: 5,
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
      vi.mocked(prisma.document.create).mockRejectedValue(
        new Error("Database error")
      );

      const request = createRequest({
        title: "새 문서",
        productId: "product-1",
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("문서 생성에 실패했습니다.");
    });
  });
});
