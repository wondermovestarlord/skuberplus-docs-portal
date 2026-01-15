/**
 * 로그인 폼 컴포넌트
 *
 * 이메일/비밀번호 입력 및 인증 처리
 * - shadcn/ui 컴포넌트 사용
 * - 에러 메시지 표시
 * - 로딩 상태 표시
 *
 * @see src/auth.ts - NextAuth 설정
 */
"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 로그인 폼 컴포넌트
 *
 * 클라이언트 컴포넌트 - 사용자 상호작용 처리
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/admin";

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /**
   * 폼 제출 핸들러
   */
  async function handleSubmit(formData: FormData) {
    setError(null);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    // 입력 검증
    if (!email || !password) {
      setError("이메일과 비밀번호를 입력해주세요.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (result?.error) {
          setError("이메일 또는 비밀번호가 올바르지 않습니다.");
          return;
        }

        // 로그인 성공 - callbackUrl로 리다이렉트
        router.push(callbackUrl);
        router.refresh();
      } catch {
        setError("로그인 중 오류가 발생했습니다.");
      }
    });
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="text-lg">로그인</CardTitle>
        <CardDescription>
          이메일과 비밀번호를 입력하세요.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-4">
          {/* 에러 메시지 */}
          {error && (
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* 이메일 입력 */}
          <div className="space-y-2">
            <Label htmlFor="email">이메일</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="admin@docs.internal"
              autoComplete="email"
              required
              disabled={isPending}
            />
          </div>

          {/* 비밀번호 입력 */}
          <div className="space-y-2">
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              required
              disabled={isPending}
            />
          </div>

          {/* 로그인 버튼 */}
          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "로그인 중..." : "로그인"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
