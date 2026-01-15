/**
 * PATCH /api/admin/documents/[id]/move API Route
 *
 * 문서를 다른 위치로 이동하는 API
 * - 인증 필수
 * - parentId, order 변경 가능
 * - 형제 문서 order 자동 조정
 *
 * @see TASK-032 - PATCH 문서 이동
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
 * 문서 이동 요청 타입
 */
interface MoveDocumentRequest {
  parentId?: string | null;
  order?: number;
}

/**
 * PATCH /api/admin/documents/[id]/move
 *
 * 문서 이동 (parentId, order 변경)
 *
 * @param request - NextRequest with JSON body
 * @param context - Route context with params.id
 * @returns 200: { document: Document }
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function PATCH(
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
    const existingDocument = await prisma.document.findUnique({
      where: { id },
    });

    if (!existingDocument) {
      return NextResponse.json(
        { error: "문서를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 요청 본문 파싱
    const body: MoveDocumentRequest = await request.json();

    // 트랜잭션으로 이동 처리
    const document = await prisma.$transaction(async (tx) => {
      const targetParentId =
        body.parentId !== undefined ? body.parentId : existingDocument.parentId;
      const targetOrder =
        body.order !== undefined ? body.order : existingDocument.order;

      // order가 변경되는 경우 형제 문서들의 order 조정
      if (body.order !== undefined) {
        const oldOrder = existingDocument.order;
        const newOrder = body.order;

        // 같은 부모 내에서 이동하는 경우
        if (targetParentId === existingDocument.parentId) {
          if (newOrder < oldOrder) {
            // 위로 이동: 새 위치 ~ 이전 위치-1 사이의 문서들을 +1
            await tx.document.updateMany({
              where: {
                parentId: targetParentId,
                productId: existingDocument.productId,
                order: { gte: newOrder, lt: oldOrder },
                id: { not: id },
              },
              data: { order: { increment: 1 } },
            });
          } else if (newOrder > oldOrder) {
            // 아래로 이동: 이전 위치+1 ~ 새 위치 사이의 문서들을 -1
            await tx.document.updateMany({
              where: {
                parentId: targetParentId,
                productId: existingDocument.productId,
                order: { gt: oldOrder, lte: newOrder },
                id: { not: id },
              },
              data: { order: { decrement: 1 } },
            });
          }
        }
      }

      // 문서 업데이트
      return tx.document.update({
        where: { id },
        data: {
          ...(body.parentId !== undefined && { parentId: body.parentId }),
          ...(body.order !== undefined && { order: body.order }),
          updatedBy: session.user.id,
        },
      });
    });

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Failed to move document:", error);
    return NextResponse.json(
      { error: "문서 이동에 실패했습니다." },
      { status: 500 }
    );
  }
}
