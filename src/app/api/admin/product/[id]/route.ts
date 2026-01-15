/**
 * Admin Product Detail API
 *
 * 개별 솔루션(Product) 관리 API
 * - GET: 솔루션 상세 조회
 * - PUT: 솔루션 수정
 * - DELETE: 솔루션 삭제
 *
 * @see prisma/schema.prisma - Product 모델
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/product/[id]
 *
 * 솔루션 상세 조회
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: { documents: true },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "솔루션을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return NextResponse.json(
      { error: "솔루션 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/product/[id]
 *
 * 솔루션 수정
 *
 * @body { name?: string, slug?: string, description?: string, icon?: string, order?: number }
 */
export async function PUT(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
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

    const { id } = await context.params;
    const body = await request.json();
    const { name, slug, description, icon, order } = body;

    // 솔루션 존재 확인
    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "솔루션을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 슬러그 변경 시 중복 확인
    if (slug && slug !== existing.slug) {
      const slugRegex = /^[a-z0-9-]+$/;
      if (!slugRegex.test(slug)) {
        return NextResponse.json(
          { error: "슬러그는 영문 소문자, 숫자, 하이픈만 사용 가능합니다." },
          { status: 400 }
        );
      }

      const slugExists = await prisma.product.findUnique({
        where: { slug },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: "이미 존재하는 슬러그입니다." },
          { status: 409 }
        );
      }
    }

    // 솔루션 수정
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(description !== undefined && { description }),
        ...(icon !== undefined && { icon }),
        ...(order !== undefined && { order }),
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Failed to update product:", error);
    return NextResponse.json(
      { error: "솔루션 수정에 실패했습니다." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/product/[id]
 *
 * 솔루션 삭제
 *
 * 주의: 연결된 문서가 있으면 삭제 불가 (onDelete: Restrict)
 */
export async function DELETE(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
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

    const { id } = await context.params;

    // 솔루션 존재 확인
    const existing = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: { documents: true },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "솔루션을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 연결된 문서가 있으면 삭제 불가
    if (existing._count.documents > 0) {
      return NextResponse.json(
        {
          error: `이 솔루션에 ${existing._count.documents}개의 문서가 있어 삭제할 수 없습니다. 먼저 문서를 삭제해주세요.`,
        },
        { status: 409 }
      );
    }

    // 솔루션 삭제
    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete product:", error);
    return NextResponse.json(
      { error: "솔루션 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
