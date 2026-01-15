/**
 * GET /api/admin/documents/[id]/versions API Route
 *
 * 문서의 버전 히스토리를 조회하는 API
 * - 인증 필수
 * - 최신순 정렬
 * - 변경자 정보 포함
 *
 * @see TASK-033 - GET 버전 히스토리
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

/**
 * Route context 타입
 */
interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/documents/[id]/versions
 *
 * 버전 히스토리 조회
 *
 * @param request - NextRequest
 * @param context - Route context with params.id
 * @returns 200: { versions: DocumentVersion[] }
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // 문서 존재 여부 확인
    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      return NextResponse.json(
        { error: "문서를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 버전 히스토리 조회 (최신순)
    const versions = await prisma.documentVersion.findMany({
      where: { documentId: id },
      orderBy: { version: "desc" },
      include: {
        updater: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({ versions });
  } catch (error) {
    console.error("Failed to fetch version history:", error);
    return NextResponse.json(
      { error: "버전 히스토리를 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
