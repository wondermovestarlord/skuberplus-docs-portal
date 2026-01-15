/**
 * Admin Sidebar 컴포넌트
 *
 * 관리자 페이지용 사이드바
 * - 제품별 문서 관리 메뉴
 * - 문서 생성/편집 네비게이션
 * - API에서 동적으로 솔루션 목록 로드
 *
 * @see src/components/ui/sidebar.tsx - ShadCN Sidebar
 */
"use client";

import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { FileText, FolderOpen, Settings, Package } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getIconByValue } from "@/components/ui/icon-picker";

/**
 * Product 타입
 */
interface Product {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
}

/**
 * 제품 아이콘 반환 - DB에서 가져온 아이콘 값 사용
 */
function getProductIcon(icon: string | null) {
  return <span className="mr-2">{getIconByValue(icon, "h-4 w-4")}</span>;
}

/**
 * Admin Sidebar 컴포넌트
 *
 * 관리자 문서 관리 네비게이션
 */
export function AdminSidebar() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const pathname = usePathname();

  /**
   * 솔루션 목록 조회
   */
  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch("/api/admin/products");
        if (response.ok) {
          const data = await response.json();
          setProducts(data.products);
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProducts();
  }, []);

  /**
   * 현재 경로가 활성화된 메뉴인지 확인
   */
  const isActive = (href: string) => pathname === href;

  return (
    <Sidebar>
      {/* Docs Portal Admin 로고 */}
      <SidebarHeader className="border-b border-border px-4 py-3">
        <Link href="/admin" className="flex items-center gap-2 text-lg font-bold">
          <span className="text-primary">Docs</span>
          <span>Portal</span>
          <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">Admin</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {/* 관리 메뉴 */}
        <SidebarGroup>
          <SidebarGroupLabel>관리</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isActive("/admin")}>
                <Link href="/admin">
                  <FolderOpen className="mr-2 h-4 w-4" />
                  <span>대시보드</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isActive("/admin/products")}>
                <Link href="/admin/products">
                  <Package className="mr-2 h-4 w-4" />
                  <span>솔루션 관리</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* 제품별 문서 관리 */}
        <SidebarGroup>
          <SidebarGroupLabel>솔루션별 문서</SidebarGroupLabel>
          <SidebarMenu>
            {isLoading ? (
              <SidebarMenuItem>
                <SidebarMenuButton disabled>
                  <Settings className="mr-2 h-4 w-4 animate-spin" />
                  <span>로딩 중...</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ) : products.length === 0 ? (
              <SidebarMenuItem>
                <SidebarMenuButton disabled>
                  <FileText className="mr-2 h-4 w-4" />
                  <span className="text-muted-foreground">솔루션 없음</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ) : (
              products.map((product) => (
                <SidebarMenuItem key={product.slug}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith(`/admin/docs/${product.slug}`)}
                  >
                    <Link href={`/admin/docs/${product.slug}`}>
                      {getProductIcon(product.icon)}
                      <span>{product.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))
            )}
          </SidebarMenu>
        </SidebarGroup>

      </SidebarContent>
    </Sidebar>
  );
}
