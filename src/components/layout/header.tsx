/**
 * Header 컴포넌트
 *
 * 공통 Header, PublicHeader, AdminHeader 제공
 * - 로고 + 제품 탭 + 검색 (PRD 섹션 7.1)
 * - PublicHeader: 로그인 버튼 없음 (F-051)
 * - AdminHeader: UserMenu (이름, 로그아웃)
 *
 * @see 02-prd.md - 7.1 레이아웃 구조
 * @see src/components/auth/user-menu.tsx - 사용자 메뉴
 */
import Link from "next/link";
import { Rocket, BarChart3, Zap } from "lucide-react";
import { UserMenu } from "@/components/auth/user-menu";
import { SearchInput } from "@/components/search/search-input";

/**
 * 사용자 정보 타입
 */
interface HeaderUser {
  id: string;
  email: string;
  name?: string | null;
  role: "ADMIN" | "EDITOR" | "VIEWER";
}

/**
 * AdminHeader Props
 */
interface AdminHeaderProps {
  /** 로그인된 사용자 정보 */
  user: HeaderUser;
  /** 사이드바 토글 버튼 (선택) */
  sidebarTrigger?: React.ReactNode;
}

/**
 * 로고 컴포넌트
 */
function Logo({ href = "/docs" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 text-lg font-bold text-foreground"
    >
      <span className="text-primary">Docs</span>
      <span>Portal</span>
    </Link>
  );
}

/**
 * 제품 아이콘 매핑
 *
 * 각 제품에 해당하는 Lucide 아이콘 반환
 */
function getProductIcon(slug: string) {
  switch (slug) {
    case "skuber-client":
      return <Rocket className="h-4 w-4" />;
    case "observability":
      return <BarChart3 className="h-4 w-4" />;
    case "optimize":
      return <Zap className="h-4 w-4" />;
    default:
      return null;
  }
}

/**
 * 제품 탭 컴포넌트
 *
 * PRD 요구사항: [로고] [제품 탭: Skuber+ | 옵저버빌리티 | 옵티마이즈] [검색]
 * ShadCN Lucide 아이콘 사용
 */
function ProductTabs() {
  const products = [
    { slug: "skuber-client", name: "Skuber+" },
    { slug: "observability", name: "옵저버빌리티" },
    { slug: "optimize", name: "옵티마이즈" },
  ];

  return (
    <nav className="hidden md:flex items-center gap-1">
      {products.map((product) => (
        <Link
          key={product.slug}
          href={`/${product.slug}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
        >
          {getProductIcon(product.slug)}
          {product.name}
        </Link>
      ))}
    </nav>
  );
}

/**
 * 기본 Header 컴포넌트
 *
 * 로고만 포함된 기본 헤더
 */
export function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center border-b border-border bg-background px-4">
      <Logo />
    </header>
  );
}

/**
 * Public Header Props
 */
interface PublicHeaderProps {
  /** 사이드바 토글 버튼 (선택) */
  sidebarTrigger?: React.ReactNode;
}

/**
 * Public Header 컴포넌트
 *
 * Confluence 스타일 - 검색만 포함된 간결한 상단 바
 * 로고와 솔루션 선택은 사이드바에 위치
 *
 * @param props - 컴포넌트 속성
 */
export function PublicHeader({ sidebarTrigger }: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-border bg-background px-4">
      {/* 좌측: 사이드바 토글 */}
      <div className="flex items-center gap-4">
        {sidebarTrigger}
      </div>

      {/* 우측: 검색 */}
      <div className="flex items-center gap-2">
        <SearchInput />
      </div>
    </header>
  );
}

/**
 * Admin Header 컴포넌트
 *
 * 사용자 메뉴가 포함된 관리자용 헤더
 * 로고는 사이드바에 있으므로 여기서는 제거
 *
 * @param props - 컴포넌트 속성
 */
export function AdminHeader({ user, sidebarTrigger }: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-border bg-background px-4">
      {/* 좌측: 사이드바 토글만 */}
      <div className="flex items-center gap-4">
        {sidebarTrigger}
      </div>

      {/* 우측: 검색 + 사용자 메뉴 */}
      <div className="flex items-center gap-4">
        <SearchInput />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
