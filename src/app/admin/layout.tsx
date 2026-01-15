/**
 * Admin Layout - 관리자 페이지 레이아웃
 *
 * 로그인 필수 영역
 * - AdminHeader: 사용자 정보, 로그아웃 버튼
 * - Sidebar + 메인 콘텐츠 영역 구성
 * - 세션 정보 표시
 *
 * 인증 검증은 이 레이아웃에서 처리
 * (미들웨어는 IP 필터링만 수행)
 *
 * @see 03-architecture.md - 2.1.1 페이지 구조
 */
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { AdminHeader } from "@/components/layout/header";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { auth } from "@/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Admin Layout 컴포넌트
 *
 * 세션이 있으면 전체 레이아웃 렌더링
 * 세션이 없으면 children만 렌더링 (로그인 페이지용)
 * 미들웨어에서 인증이 필요한 페이지는 리다이렉트 처리
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // 세션이 없으면 children만 렌더링 (로그인 페이지)
  // 다른 페이지는 미들웨어에서 리다이렉트 처리됨
  if (!session?.user) {
    return <>{children}</>;
  }

  const user = {
    id: session.user.id,
    email: session.user.email || "",
    name: session.user.name,
    role: session.user.role,
  };

  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <AdminHeader user={user} sidebarTrigger={<SidebarTrigger />} />
        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
