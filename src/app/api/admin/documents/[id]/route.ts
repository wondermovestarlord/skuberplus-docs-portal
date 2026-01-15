/**
 * PUT/DELETE /api/admin/documents/[id] API Route
 *
 * 문서 수정 및 삭제 관리자 API
 * - 인증 필수
 * - 존재하지 않으면 404
 *
 * @see TASK-030 - PUT /api/admin/documents/[id]
 * @see TASK-031 - DELETE /api/admin/documents/[id]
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
 * 문서 수정 요청 타입
 */
interface UpdateDocumentRequest {
  title?: string;
  slug?: string;
  content?: string;
  isFolder?: boolean;
  isPublished?: boolean;
  parentId?: string | null;
  order?: number;
  section?: string | null;
  sectionOrder?: number;
}

/**
 * PUT /api/admin/documents/[id]
 *
 * 문서 수정
 *
 * @param request - NextRequest with JSON body
 * @param context - Route context with params.id
 * @returns 200: { document: Document }
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function PUT(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  return handleDocumentUpdate(request, context);
}

/**
 * PATCH /api/admin/documents/[id]
 *
 * 문서 부분 수정 (alias for PUT)
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  return handleDocumentUpdate(request, context);
}

/**
 * 문서 업데이트 공통 처리 함수
 */
async function handleDocumentUpdate(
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
    const body: UpdateDocumentRequest = await request.json();

    // 문서 업데이트
    const document = await prisma.document.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.slug !== undefined && { slug: body.slug }),
        ...(body.content !== undefined && { content: body.content }),
        ...(body.isFolder !== undefined && { isFolder: body.isFolder }),
        ...(body.isPublished !== undefined && { isPublished: body.isPublished }),
        ...(body.parentId !== undefined && { parentId: body.parentId }),
        ...(body.order !== undefined && { order: body.order }),
        ...(body.section !== undefined && { section: body.section }),
        ...(body.sectionOrder !== undefined && { sectionOrder: body.sectionOrder }),
        updatedBy: session.user.id,
      },
    });

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Failed to update document:", error);
    return NextResponse.json(
      { error: "문서 수정에 실패했습니다." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/documents/[id]
 *
 * 문서 삭제
 *
 * @param request - NextRequest
 * @param context - Route context with params.id
 * @returns 200: { success: true, message: string }
 * @returns 401: { error: string } - 인증 필요
 * @returns 404: { error: string } - 문서 없음
 * @returns 500: { error: string }
 */
export async function DELETE(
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

    // 문서 삭제
    await prisma.document.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "문서가 삭제되었습니다.",
    });
  } catch (error) {
    console.error("Failed to delete document:", error);
    return NextResponse.json(
      { error: "문서 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
