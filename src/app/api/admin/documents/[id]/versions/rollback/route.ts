/**
 * POST /api/admin/documents/[id]/versions/rollback API Route
 *
 * 문서를 이전 버전으로 롤백하는 API
 * - 인증 필수
 * - 지정 버전으로 롤백
 * - 롤백 시 새 버전 생성
 *
 * @see TASK-034 - POST 버전 롤백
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
 * 롤백 요청 타입
 */
interface RollbackRequest {
  versionId: string;
}

/**
 * POST /api/admin/documents/[id]/versions/rollback
 *
 * 버전 롤백
 *
 * @param request - NextRequest with JSON body { versionId }
 * @param context - Route context with params.id
 * @returns 200: { document: Document, newVersion: DocumentVersion }
 * @returns 400: { error: string } - versionId 누락
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서/버전 없음
 * @returns 500: { error: string }
 */
export async function POST(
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

    // 요청 본문 파싱
    const body: Partial<RollbackRequest> = await request.json();

    // 필수 필드 검증
    if (!body.versionId) {
      return NextResponse.json(
        { error: "versionId는 필수입니다." },
        { status: 400 }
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

    // 버전 존재 여부 확인
    const targetVersion = await prisma.documentVersion.findUnique({
      where: { id: body.versionId },
    });

    if (!targetVersion || targetVersion.documentId !== id) {
      return NextResponse.json(
        { error: "버전을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 트랜잭션으로 롤백 처리
    const result = await prisma.$transaction(async (tx) => {
      // 최신 버전 번호 조회
      const latestVersion = await tx.documentVersion.findFirst({
        where: { documentId: id },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const newVersionNumber = (latestVersion?.version ?? 0) + 1;

      // 새 버전 생성 (롤백된 내용으로)
      const newVersion = await tx.documentVersion.create({
        data: {
          documentId: id,
          version: newVersionNumber,
          title: targetVersion.title,
          content: targetVersion.content,
          updatedBy: session.user.id,
        },
      });

      // 문서 업데이트
      const updatedDocument = await tx.document.update({
        where: { id },
        data: {
          title: targetVersion.title,
          content: targetVersion.content,
          updatedBy: session.user.id,
        },
      });

      return { document: updatedDocument, newVersion };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to rollback version:", error);
    return NextResponse.json(
      { error: "버전 롤백에 실패했습니다." },
      { status: 500 }
    );
  }
}
