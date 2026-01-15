/**
 * POST /api/admin/upload API Route
 *
 * 이미지 업로드 API
 * - 인증 필수
 * - 이미지 파일만 허용 (jpg, png, gif, webp)
 * - 5MB 크기 제한
 * - 고유 파일명으로 저장
 *
 * @see TASK-036 - POST /api/admin/upload
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { nanoid } from "nanoid";

/**
 * 허용된 MIME 타입
 */
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

/**
 * 최대 파일 크기 (5MB)
 */
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * MIME 타입에서 확장자 추출
 */
function getExtension(mimeType: string): string {
  const extensions: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
  };
  return extensions[mimeType] || ".bin";
}

/**
 * POST /api/admin/upload
 *
 * 이미지 파일 업로드
 *
 * @param request - NextRequest with FormData
 * @returns 200: { url: string }
 * @returns 400: { error: string } - 파일 없음, 형식 오류, 크기 초과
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

    // FormData 파싱
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    // 파일 존재 확인
    if (!file) {
      return NextResponse.json(
        { error: "파일이 필요합니다." },
        { status: 400 }
      );
    }

    // MIME 타입 검증
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "이미지 파일만 업로드할 수 있습니다." },
        { status: 400 }
      );
    }

    // 파일 크기 검증
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "파일 크기는 5MB 이하여야 합니다." },
        { status: 400 }
      );
    }

    // 고유 파일명 생성
    const extension = getExtension(file.type);
    const uniqueId = nanoid(12);
    const fileName = `${uniqueId}${extension}`;

    // 업로드 디렉토리 생성 (data/uploads - 영구 저장소)
    const uploadDir = join(process.cwd(), "data", "uploads");
    await mkdir(uploadDir, { recursive: true });

    // 파일 저장
    const filePath = join(uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    // URL 반환
    const url = `/uploads/${fileName}`;
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json(
      { error: "파일 업로드에 실패했습니다." },
      { status: 500 }
    );
  }
}
