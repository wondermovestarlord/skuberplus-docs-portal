/**
 * GET /api/admin/products/[productSlug]/documents API 테스트
 *
 * 특정 제품의 문서 목록 조회 API 테스트
 *
 * @see TASK-055 - Admin 제품별 문서 목록 페이지
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// Prisma 모킹
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findUnique: vi.fn(),
    },
    document: {
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { GET } from "./route";

describe("GET /api/admin/products/[productSlug]/documents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * 테스트용 NextRequest 생성 헬퍼
   */
  function createRequest(productSlug: string): NextRequest {
    return new NextRequest(
      `http://localhost:3000/api/admin/products/${productSlug}/documents`
    );
  }

  /**
   * 테스트용 params 생성 헬퍼
   */
  function createParams(productSlug: string) {
    return Promise.resolve({ productSlug });
  }

  it("should return product and documents", async () => {
    // Arrange
    const mockProduct = {
      id: "prod1",
      name: "Skuber+ Client",
      slug: "skuber-client",
      description: "클라이언트 솔루션",
    };

    const mockDocuments = [
      {
        id: "doc1",
        title: "시작하기",
        slug: "getting-started",
        isPublished: true,
        order: 0,
        parentId: null,
        updatedAt: new Date("2026-01-15"),
      },
      {
        id: "doc2",
        title: "설치 가이드",
        slug: "installation",
        isPublished: false,
        order: 1,
        parentId: null,
        updatedAt: new Date("2026-01-14"),
      },
    ];

    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as never);
    vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments as never);

    // Act
    const response = await GET(
      createRequest("skuber-client"),
      { params: createParams("skuber-client") }
    );
    const data = await response.json();

    // Assert
    expect(response).toBeInstanceOf(NextResponse);
    expect(response.status).toBe(200);
    expect(data.product).toEqual(mockProduct);
    expect(data.documents).toHaveLength(2);
  });

  it("should transform isPublished to status field", async () => {
    // Arrange
    const mockProduct = {
      id: "prod1",
      name: "Test Product",
      slug: "test-product",
      description: null,
    };

    const mockDocuments = [
      {
        id: "doc1",
        title: "Published Doc",
        slug: "published-doc",
        isPublished: true,
        order: 0,
        parentId: null,
        updatedAt: new Date("2026-01-15"),
      },
      {
        id: "doc2",
        title: "Draft Doc",
        slug: "draft-doc",
        isPublished: false,
        order: 1,
        parentId: null,
        updatedAt: new Date("2026-01-14"),
      },
    ];

    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as never);
    vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments as never);

    // Act
    const response = await GET(
      createRequest("test-product"),
      { params: createParams("test-product") }
    );
    const data = await response.json();

    // Assert
    expect(data.documents[0].status).toBe("published");
    expect(data.documents[1].status).toBe("draft");
  });

  it("should return 404 when product not found", async () => {
    // Arrange
    vi.mocked(prisma.product.findUnique).mockResolvedValue(null);

    // Act
    const response = await GET(
      createRequest("non-existent"),
      { params: createParams("non-existent") }
    );
    const data = await response.json();

    // Assert
    expect(response.status).toBe(404);
    expect(data.error).toBeDefined();
  });

  it("should filter documents by productId", async () => {
    // Arrange
    const mockProduct = {
      id: "prod1",
      name: "Test Product",
      slug: "test-product",
      description: null,
    };

    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as never);
    vi.mocked(prisma.document.findMany).mockResolvedValue([]);

    // Act
    await GET(
      createRequest("test-product"),
      { params: createParams("test-product") }
    );

    // Assert
    expect(prisma.document.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { productId: "prod1" },
      })
    );
  });

  it("should order documents by order field", async () => {
    // Arrange
    const mockProduct = {
      id: "prod1",
      name: "Test Product",
      slug: "test-product",
      description: null,
    };

    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as never);
    vi.mocked(prisma.document.findMany).mockResolvedValue([]);

    // Act
    await GET(
      createRequest("test-product"),
      { params: createParams("test-product") }
    );

    // Assert
    expect(prisma.document.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { order: "asc" },
      })
    );
  });

  it("should return documents with parentId for tree structure", async () => {
    // Arrange
    const mockProduct = {
      id: "prod1",
      name: "Test Product",
      slug: "test-product",
      description: null,
    };

    const mockDocuments = [
      {
        id: "doc1",
        title: "Parent Doc",
        slug: "parent-doc",
        isPublished: true,
        order: 0,
        parentId: null,
        updatedAt: new Date("2026-01-15"),
      },
      {
        id: "doc2",
        title: "Child Doc",
        slug: "child-doc",
        isPublished: true,
        order: 0,
        parentId: "doc1",
        updatedAt: new Date("2026-01-14"),
      },
    ];

    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as never);
    vi.mocked(prisma.document.findMany).mockResolvedValue(mockDocuments as never);

    // Act
    const response = await GET(
      createRequest("test-product"),
      { params: createParams("test-product") }
    );
    const data = await response.json();

    // Assert
    expect(data.documents[0].parentId).toBeNull();
    expect(data.documents[1].parentId).toBe("doc1");
  });

  it("should return 500 on database error", async () => {
    // Arrange
    vi.mocked(prisma.product.findUnique).mockRejectedValue(
      new Error("Database connection failed")
    );

    // Act
    const response = await GET(
      createRequest("test-product"),
      { params: createParams("test-product") }
    );
    const data = await response.json();

    // Assert
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
});
