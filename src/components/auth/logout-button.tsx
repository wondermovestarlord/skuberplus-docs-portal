/**
 * 로그아웃 버튼 컴포넌트
 *
 * NextAuth signOut 함수를 호출하여 세션 종료
 * - 로그아웃 후 /admin/login으로 리다이렉트
 *
 * @see src/auth.ts - NextAuth 설정
 */
"use client";

import { useTransition } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

/**
 * 로그아웃 버튼 Props
 */
interface LogoutButtonProps {
  /** 버튼 스타일 변형 */
  variant?: "default" | "destructive" | "outline" | "ghost";
  /** 아이콘만 표시 */
  iconOnly?: boolean;
  /** 추가 클래스명 */
  className?: string;
}

/**
 * 로그아웃 버튼 컴포넌트
 *
 * @param props - 컴포넌트 속성
 */
export function LogoutButton({
  variant = "ghost",
  iconOnly = false,
  className,
}: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();

  /**
   * 로그아웃 핸들러
   */
  function handleLogout() {
    startTransition(async () => {
      await signOut({
        redirectTo: "/admin/login",
      });
    });
  }

  return (
    <Button
      variant={variant}
      size={iconOnly ? "icon" : "default"}
      onClick={handleLogout}
      disabled={isPending}
      className={className}
    >
      <LogOut className={iconOnly ? "h-4 w-4" : "mr-2 h-4 w-4"} />
      {!iconOnly && (isPending ? "로그아웃 중..." : "로그아웃")}
    </Button>
  );
}
