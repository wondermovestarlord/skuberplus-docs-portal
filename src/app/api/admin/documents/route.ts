/**
 * GET/POST /api/admin/documents API Route
 *
 * - GET: 특정 문서 조회 (productSlug, docSlug 쿼리 파라미터)
 * - POST: 새 문서 생성
 *
 * @see TASK-029 - POST /api/admin/documents
 * @see TASK-054 - Admin 문서 편집 페이지
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { nanoid } from "nanoid";

/**
 * GET /api/admin/documents
 *
 * productSlug와 docSlug로 특정 문서 조회
 *
 * @param request - NextRequest with query params
 * @returns 200: { document: DocumentWithProduct }
 * @returns 400: { error: string } - 필수 파라미터 누락
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 쿼리 파라미터 추출
    const { searchParams } = new URL(request.url);
    const productSlug = searchParams.get("productSlug");
    const docSlug = searchParams.get("docSlug");

    // 필수 파라미터 검증
    if (!productSlug || !docSlug) {
      return NextResponse.json(
        { error: "productSlug와 docSlug는 필수입니다." },
        { status: 400 }
      );
    }

    // 제품 조회
    const product = await prisma.product.findUnique({
      where: { slug: productSlug },
      select: { id: true, name: true, slug: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "제품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 문서 조회 (해당 제품에 속한 문서 중 slug가 일치하는 것)
    // slug는 전체 경로(productSlug/docSlug) 또는 docSlug만 있을 수 있음
    const fullSlug = `${productSlug}/${docSlug}`;
    const document = await prisma.document.findFirst({
      where: {
        productId: product.id,
        OR: [
          { slug: docSlug },
          { slug: fullSlug },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        isPublished: true,
        parentId: true,
        section: true,
        sectionOrder: true,
        updatedAt: true,
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        updater: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: "문서를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // isPublished → status 변환
    const transformedDocument = {
      id: document.id,
      title: document.title,
      slug: document.slug,
      content: document.content,
      status: document.isPublished ? "published" : "draft",
      parentId: document.parentId,
      section: document.section,
      sectionOrder: document.sectionOrder,
      updatedAt: document.updatedAt.toISOString(),
      product: document.product,
      updater: document.updater,
    };

    return NextResponse.json({ document: transformedDocument });
  } catch (error) {
    console.error("Failed to fetch document:", error);
    return NextResponse.json(
      { error: "문서를 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 문서 생성 요청 타입
 */
interface CreateDocumentRequest {
  title: string;
  productId: string;
  content?: string;
  isFolder?: boolean;
  parentId?: string | null;
  order?: number;
  isPublished?: boolean;
  section?: string | null;
  sectionOrder?: number;
}

/**
 * 한글 제목을 slug로 변환
 * - 영문/숫자는 그대로
 * - 공백/특수문자는 하이픈으로
 * - nanoid 접미사 추가로 유니크성 보장
 */
function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s]/g, "")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 50);

  return `${base || "doc"}-${nanoid(8)}`;
}

/**
 * POST /api/admin/documents
 *
 * 새 문서 생성
 *
 * @param request - NextRequest with JSON body
 * @returns 201: { document: Document }
 * @returns 400: { error: string } - 필수 필드 누락
 * @returns 401: { error: string } - 인증 필요
 * @returns 500: { error: string }
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 요청 본문 파싱
    const body: CreateDocumentRequest = await request.json();

    // 필수 필드 검증
    if (!body.title) {
      return NextResponse.json(
        { error: "title은 필수입니다." },
        { status: 400 }
      );
    }

    if (!body.productId) {
      return NextResponse.json(
        { error: "productId는 필수입니다." },
        { status: 400 }
      );
    }

    // 제품 slug 조회 (URL 라우팅에 필요)
    const product = await prisma.product.findUnique({
      where: { id: body.productId },
      select: { slug: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "제품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // slug 생성: productSlug/docSlug 형태 (라우팅과 일치)
    const docSlug = generateSlug(body.title);
    const fullSlug = `${product.slug}/${docSlug}`;

    // 문서 생성
    const document = await prisma.document.create({
      data: {
        title: body.title,
        slug: fullSlug,
        content: body.content ?? "",
        isFolder: body.isFolder ?? false,
        isPublished: body.isPublished ?? false,
        parentId: body.parentId ?? null,
        order: body.order ?? 0,
        section: body.section ?? null,
        sectionOrder: body.sectionOrder ?? 0,
        productId: body.productId,
        createdBy: session.user.id,
        updatedBy: session.user.id,
      },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error("Failed to create document:", error);
    return NextResponse.json(
      { error: "문서 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
