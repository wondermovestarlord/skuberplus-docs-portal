/**
 * Admin 비밀번호 변경 API
 *
 * PUT /api/admin/user/password
 * - 현재 비밀번호 확인 후 새 비밀번호로 변경
 * - 로그인된 사용자만 자신의 비밀번호 변경 가능
 */
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";

/**
 * 비밀번호 변경 요청 타입
 */
interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * PUT - 비밀번호 변경
 */
export async function PUT(request: Request) {
  try {
    // 인증 확인
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    // 요청 본문 파싱
    const body: PasswordChangeRequest = await request.json();
    const { currentPassword, newPassword } = body;

    // 유효성 검사
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "현재 비밀번호와 새 비밀번호를 모두 입력해주세요." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "새 비밀번호는 8자 이상이어야 합니다." },
        { status: 400 }
      );
    }

    // 현재 사용자 조회
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, password: true },
    });

    if (!user || !user.password) {
      return NextResponse.json(
        { error: "사용자를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 현재 비밀번호 확인
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { error: "현재 비밀번호가 일치하지 않습니다." },
        { status: 400 }
      );
    }

    // 새 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // 비밀번호 업데이트
    await prisma.user.update({
      where: { id: session.user.id },
      data: { password: hashedPassword },
    });

    return NextResponse.json({ message: "비밀번호가 변경되었습니다." });
  } catch (error) {
    console.error("Password change error:", error);
    return NextResponse.json(
      { error: "비밀번호 변경 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
