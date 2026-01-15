/**
 * GET /api/documents/[id] API Route
 *
 * 단일 문서를 ID로 조회하는 API
 * - ID로 문서 조회
 * - content, title, slug 포함
 * - 존재하지 않으면 404
 *
 * @see TASK-028 - GET /api/documents/[id]
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Route context 타입
 */
interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/documents/[id]
 *
 * 단일 문서 상세 조회
 *
 * @param request - NextRequest
 * @param context - Route context with params.id
 * @returns 200: { document: DocumentDetail }
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;

    const document = await prisma.document.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        isFolder: true,
        isPublished: true,
        createdAt: true,
        updatedAt: true,
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
        creator: {
          select: {
            name: true,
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

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Failed to fetch document:", error);
    return NextResponse.json(
      { error: "문서를 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
