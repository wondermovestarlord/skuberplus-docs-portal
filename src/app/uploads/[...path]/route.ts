/**
 * GET /uploads/[...path] API Route
 *
 * 업로드된 파일을 서빙하는 API
 * - data/uploads/ 영구 저장소에서 파일 서빙
 * - standalone 모드에서 정적 파일 직접 서빙
 * - 이미지 파일 MIME 타입 지원
 */
import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import { join } from "path";

/**
 * MIME 타입 매핑
 */
const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
};

/**
 * 확장자에서 MIME 타입 가져오기
 */
function getMimeType(filename: string): string {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
  return MIME_TYPES[ext] || "application/octet-stream";
}

/**
 * GET /uploads/[...path]
 *
 * 업로드된 파일 서빙
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  try {
    const { path } = await params;
    // data/uploads/ 영구 저장소에서 파일 서빙
    const filePath = join(process.cwd(), "data", "uploads", ...path);

    // 파일 존재 확인
    try {
      await stat(filePath);
    } catch {
      return NextResponse.json(
        { error: "파일을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 파일 읽기
    const fileBuffer = await readFile(filePath);
    const filename = path[path.length - 1];
    const mimeType = getMimeType(filename);

    // 응답 반환
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("File serve error:", error);
    return NextResponse.json(
      { error: "파일 서빙에 실패했습니다." },
      { status: 500 }
    );
  }
}
