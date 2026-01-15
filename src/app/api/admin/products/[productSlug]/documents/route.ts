/**
 * GET /api/admin/products/[productSlug]/documents API Route
 *
 * 특정 제품의 문서 목록을 조회하는 API
 * - 제품 정보 반환
 * - 해당 제품의 모든 문서 목록 반환 (트리 구조 지원)
 *
 * @see TASK-055 - Admin 제품별 문서 목록 페이지
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * 제품 응답 타입
 */
interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

/**
 * 문서 응답 타입 (트리 구조 지원)
 */
interface DocumentResponse {
  id: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  order: number;
  parentId: string | null;
  isFolder: boolean;
  section: string | null;
  sectionOrder: number;
  updatedAt: string;
}

/**
 * Route params 타입
 */
interface RouteParams {
  params: Promise<{ productSlug: string }>;
}

/**
 * GET /api/admin/products/[productSlug]/documents
 *
 * 특정 제품의 문서 목록 조회
 *
 * @param request - Next.js Request 객체
 * @param context - Route params (productSlug)
 * @returns 200: { product: ProductResponse, documents: DocumentResponse[] }
 * @returns 404: { error: string } - 제품을 찾을 수 없음
 * @returns 500: { error: string } - 서버 오류
 */
export async function GET(
  request: NextRequest,
  context: RouteParams
): Promise<NextResponse> {
  try {
    // params를 await하여 productSlug 추출 (Next.js 15 async params)
    const { productSlug } = await context.params;

    // 제품 조회
    const product = await prisma.product.findUnique({
      where: { slug: productSlug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
    });

    // 제품이 없으면 404 반환
    if (!product) {
      return NextResponse.json(
        { error: "제품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 해당 제품의 문서 목록 조회 (섹션 정보 포함)
    const documents = await prisma.document.findMany({
      where: { productId: product.id },
      select: {
        id: true,
        title: true,
        slug: true,
        isPublished: true,
        isFolder: true,
        order: true,
        parentId: true,
        section: true,
        sectionOrder: true,
        updatedAt: true,
      },
      orderBy: [{ sectionOrder: "asc" }, { order: "asc" }],
    });

    // isPublished → status 변환 (섹션 정보 포함)
    const transformedDocuments: DocumentResponse[] = documents.map((doc) => ({
      id: doc.id,
      title: doc.title,
      slug: doc.slug,
      status: doc.isPublished ? "published" : "draft",
      order: doc.order,
      parentId: doc.parentId,
      isFolder: doc.isFolder,
      section: doc.section,
      sectionOrder: doc.sectionOrder,
      updatedAt: doc.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      product: product as ProductResponse,
      documents: transformedDocuments,
    });
  } catch (error) {
    console.error("Failed to fetch product documents:", error);
    return NextResponse.json(
      { error: "문서 목록을 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
