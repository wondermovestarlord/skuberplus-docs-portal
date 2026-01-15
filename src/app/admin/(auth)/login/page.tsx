/**
 * 관리자 로그인 페이지
 *
 * 이메일/비밀번호 기반 인증 폼
 * - shadcn/ui 컴포넌트 사용
 * - 다크 테마 스타일 적용
 * - 로그인 성공 시 callbackUrl 또는 /admin으로 리다이렉트
 * - 이미 로그인된 상태면 /admin으로 자동 리다이렉트
 *
 * @see 03-architecture.md - 2.1.1 페이지 구조
 * @see 02-prd.md - 3.2 기능 상세: F-040~F-042
 */
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth/login-form";

/**
 * 로그인 폼 로딩 스켈레톤
 */
function LoginFormSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-lg border border-border p-6">
      <div className="h-6 w-24 rounded bg-muted" />
      <div className="h-4 w-40 rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-4 w-16 rounded bg-muted" />
        <div className="h-10 rounded bg-muted" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-20 rounded bg-muted" />
        <div className="h-10 rounded bg-muted" />
      </div>
      <div className="h-10 rounded bg-muted" />
    </div>
  );
}

/**
 * 로그인 페이지 컴포넌트
 *
 * 이미 로그인된 상태면 /admin으로 리다이렉트
 */
export default async function LoginPage() {
  // 이미 로그인된 상태인지 확인
  const session = await auth();

  if (session?.user) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        {/* 헤더 */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">
            Docs Portal
          </h1>
          <p className="mt-2 text-muted-foreground">
            관리자 로그인
          </p>
        </div>

        {/* 로그인 폼 - useSearchParams 사용으로 Suspense 필요 */}
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
