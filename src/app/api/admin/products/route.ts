/**
 * Admin Products API
 *
 * 솔루션(Product) 관리 API
 * - GET: 전체 솔루션 목록 조회
 * - POST: 새 솔루션 생성
 *
 * @see prisma/schema.prisma - Product 모델
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/products
 *
 * 모든 솔루션 목록 조회 (문서 수 포함)
 */
export async function GET(): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        order: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { documents: true },
        },
      },
      orderBy: { order: "asc" },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json(
      { error: "솔루션 목록을 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/products
 *
 * 새 솔루션 생성
 *
 * @body { name: string, slug: string, description?: string, icon?: string }
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    // ADMIN 권한 확인
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "관리자 권한이 필요합니다." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, slug, description, icon } = body;

    // 필수 필드 검증
    if (!name || !slug) {
      return NextResponse.json(
        { error: "솔루션명과 슬러그는 필수입니다." },
        { status: 400 }
      );
    }

    // 슬러그 형식 검증 (영문 소문자, 숫자, 하이픈만)
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      return NextResponse.json(
        { error: "슬러그는 영문 소문자, 숫자, 하이픈만 사용 가능합니다." },
        { status: 400 }
      );
    }

    // 슬러그 중복 확인
    const existing = await prisma.product.findUnique({
      where: { slug },
    });

    if (existing) {
      return NextResponse.json(
        { error: "이미 존재하는 슬러그입니다." },
        { status: 409 }
      );
    }

    // 최대 order 값 조회
    const maxOrder = await prisma.product.aggregate({
      _max: { order: true },
    });

    // 새 솔루션 생성
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description: description || null,
        icon: icon || null,
        order: (maxOrder._max.order ?? -1) + 1,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      { error: "솔루션 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
