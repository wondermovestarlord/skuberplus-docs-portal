/**
 * Public Layout - 공개 사이트 레이아웃
 *
 * 로그인 UI 없는 공개 문서 열람용 레이아웃
 * - PublicHeader: 로그인 버튼 없음
 * - Sidebar + 메인 콘텐츠 영역 구성
 * - 반응형 레이아웃 (모바일 대응)
 *
 * @see 02-prd.md - 1.2 사이트 구조 개요
 */
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { PublicHeader } from "@/components/layout/header";
import { PublicSidebar } from "@/components/layout/public-sidebar";

/**
 * Public Layout 컴포넌트
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <PublicSidebar />
      <SidebarInset>
        <PublicHeader sidebarTrigger={<SidebarTrigger />} />
        <main className="flex-1 p-1">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
