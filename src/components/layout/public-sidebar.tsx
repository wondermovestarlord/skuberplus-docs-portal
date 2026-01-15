/**
 * Public Sidebar 컴포넌트
 *
 * CAST AI 스타일 문서 사이드바
 * - 섹션(대분류) 라벨로 그룹핑
 * - 섹션 라벨은 클릭 불가 (순수 분류용)
 * - 무제한 계층 지원 (부모-자식-손자...)
 *
 * @see 02-prd.md - F-020 트리 뷰
 */
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronRight,
  ChevronDown,
  Home,
  ChevronsUpDown,
} from "lucide-react";
import { getIconByValue } from "@/components/ui/icon-picker";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

/**
 * 문서 트리 노드 타입
 */
interface DocumentNode {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
  order: number;
  children: DocumentNode[];
}

/**
 * 섹션 타입
 */
interface Section {
  name: string;
  order: number;
  documents: DocumentNode[];
}

/**
 * 제품 정보 타입
 */
interface ProductInfo {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

/**
 * API 응답 타입
 */
interface SidebarData {
  product: ProductInfo | null;
  sections: Section[];
  documentTree: DocumentNode[];
}

/**
 * 제품 아이콘 반환 - DB에 저장된 아이콘 값 사용
 */
function getProductIcon(icon: string | null, className: string = "h-4 w-4") {
  return getIconByValue(icon, className);
}

/**
 * 현재 slug가 특정 노드의 하위에 있는지 확인
 */
function isNodeOrAncestorActive(
  node: DocumentNode,
  currentSlug: string
): boolean {
  if (currentSlug === node.slug) return true;
  if (currentSlug.startsWith(node.slug + "/")) return true;
  return node.children.some((child) =>
    isNodeOrAncestorActive(child, currentSlug)
  );
}

/**
 * 문서 트리 아이템 (재귀 렌더링) - CAST AI 스타일
 */
function DocumentTreeItem({
  node,
  currentSlug,
  depth = 0,
}: {
  node: DocumentNode;
  currentSlug: string;
  depth?: number;
}) {
  const isActive = currentSlug === node.slug;
  const hasActiveChild = isNodeOrAncestorActive(node, currentSlug);
  const [isOpen, setIsOpen] = useState(hasActiveChild);
  const hasChildren = node.children && node.children.length > 0;

  // 현재 문서가 이 폴더 하위에 있으면 자동으로 열기
  useEffect(() => {
    if (hasActiveChild) {
      setIsOpen(true);
    }
  }, [hasActiveChild]);

  // 자식이 있는 경우 - 펼침 가능 + 클릭으로 문서 이동
  if (hasChildren) {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuSubItem>
          <div className="flex items-center w-full">
            {/* 펼침/접힘 버튼 */}
            <CollapsibleTrigger asChild>
              <button
                className="p-1 hover:bg-muted rounded-sm flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(!isOpen);
                }}
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                )}
              </button>
            </CollapsibleTrigger>
            {/* 문서 링크 (폴더가 아닌 경우에만) */}
            {node.isFolder ? (
              <SidebarMenuSubButton className="flex-1 cursor-default">
                <span className="truncate">{node.title}</span>
              </SidebarMenuSubButton>
            ) : (
              <SidebarMenuSubButton asChild isActive={isActive} className="flex-1">
                <Link href={`/${node.slug}`}>
                  <span className="truncate">{node.title}</span>
                </Link>
              </SidebarMenuSubButton>
            )}
          </div>
          <CollapsibleContent>
            <SidebarMenuSub>
              {node.children
                .sort((a, b) => a.order - b.order)
                .map((child) => (
                  <DocumentTreeItem
                    key={child.id}
                    node={child}
                    currentSlug={currentSlug}
                    depth={depth + 1}
                  />
                ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuSubItem>
      </Collapsible>
    );
  }

  // 폴더지만 자식이 없는 경우 - 표시만
  if (node.isFolder) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton className="cursor-default opacity-60">
          <span className="truncate">{node.title}</span>
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    );
  }

  // 일반 문서인 경우
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild isActive={isActive}>
        <Link href={`/${node.slug}`}>
          <span className="truncate">{node.title}</span>
        </Link>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}

/**
 * 최상위 문서 아이템 (루트 레벨) - 섹션 내 문서
 */
function RootDocumentItem({
  node,
  currentSlug,
}: {
  node: DocumentNode;
  currentSlug: string;
}) {
  const isActive = currentSlug === node.slug;
  const hasActiveChild = isNodeOrAncestorActive(node, currentSlug);
  const [isOpen, setIsOpen] = useState(hasActiveChild);
  const hasChildren = node.children && node.children.length > 0;

  useEffect(() => {
    if (hasActiveChild) {
      setIsOpen(true);
    }
  }, [hasActiveChild]);

  // 자식이 있는 경우 - 펼침 가능 + 클릭으로 문서 이동
  if (hasChildren) {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuItem>
          <div className="flex items-center w-full">
            {/* 펼침/접힘 버튼 */}
            <CollapsibleTrigger asChild>
              <button
                className="p-1 hover:bg-muted rounded-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(!isOpen);
                }}
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                )}
              </button>
            </CollapsibleTrigger>
            {/* 문서 링크 (폴더가 아닌 경우에만) */}
            {node.isFolder ? (
              <SidebarMenuButton className="flex-1 cursor-default">
                <span className="truncate">{node.title}</span>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton asChild isActive={isActive} className="flex-1">
                <Link href={`/${node.slug}`}>
                  <span className="truncate">{node.title}</span>
                </Link>
              </SidebarMenuButton>
            )}
          </div>
          <CollapsibleContent>
            <SidebarMenuSub>
              {node.children
                .sort((a, b) => a.order - b.order)
                .map((child) => (
                  <DocumentTreeItem
                    key={child.id}
                    node={child}
                    currentSlug={currentSlug}
                    depth={1}
                  />
                ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  }

  // 단일 문서인 경우 (자식 없음)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive}>
        <Link href={`/${node.slug}`}>
          <span className="truncate">{node.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/**
 * Public Sidebar 컴포넌트
 *
 * CAST AI 스타일 - 섹션별 그룹핑 + 무제한 계층 트리
 */
export function PublicSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState<SidebarData>({
    product: null,
    sections: [],
    documentTree: [],
  });
  const [products, setProducts] = useState<ProductInfo[]>([]);
  const [loading, setLoading] = useState(true);

  // URL에서 제품 slug 추출
  const productSlug = pathname.split("/")[1] || "";
  const currentDocSlug = pathname.slice(1); // 앞의 / 제거

  /**
   * 전체 제품 목록 로드
   */
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const json = await res.json();
          setProducts(json.products || []);
        }
      } catch {
        // 에러 무시
      }
    };
    fetchProducts();
  }, []);

  /**
   * 선택된 제품의 문서 트리 로드
   */
  useEffect(() => {
    // docs 홈이나 search 페이지면 사이드바 비우기
    if (!productSlug || productSlug === "docs" || productSlug === "search") {
      setData({ product: null, sections: [], documentTree: [] });
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/sidebar/${productSlug}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        } else {
          setData({ product: null, sections: [], documentTree: [] });
        }
      } catch {
        setData({ product: null, sections: [], documentTree: [] });
      }
      setLoading(false);
    };

    fetchData();
  }, [productSlug]);

  /**
   * 솔루션 선택 핸들러
   */
  const handleProductSelect = (slug: string) => {
    router.push(`/${slug}`);
  };

  return (
    <Sidebar>
      {/* 상단 고정 영역 */}
      <div className="sticky top-0 z-10 bg-sidebar">
        {/* Docs Portal 로고 */}
        <SidebarHeader className="border-b border-border px-4 py-3">
          <Link href="/docs" className="flex items-center gap-2 text-lg font-bold">
            <span className="text-primary">Docs</span>
            <span>Portal</span>
          </Link>
        </SidebarHeader>

        {/* 솔루션 선택 드롭다운 */}
        <div className="border-b border-border p-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center justify-between w-full px-2 py-2 rounded-md hover:bg-muted transition-colors">
                <div className="flex items-center gap-2">
                  {data.product ? (
                    <>
                      {getProductIcon(data.product.icon)}
                      <span className="font-medium truncate">
                        {data.product.name}
                      </span>
                    </>
                  ) : (
                    <>
                      {getIconByValue(null)}
                      <span className="font-medium">솔루션 선택</span>
                    </>
                  )}
                </div>
                <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-[200px]">
              {products.map((product) => (
                <DropdownMenuItem
                  key={product.id}
                  onClick={() => handleProductSelect(product.slug)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  {getProductIcon(product.icon)}
                  <span>{product.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* 홈 링크 */}
        <SidebarGroup className="py-1">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/docs"}>
                <Link href="/docs">
                  <Home className="h-4 w-4" />
                  <span>문서 홈</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </div>

      <SidebarContent>
        {/* 섹션별 문서 트리 */}
        {loading ? (
          <SidebarGroup>
            <SidebarGroupLabel>로딩 중...</SidebarGroupLabel>
          </SidebarGroup>
        ) : data.sections && data.sections.length > 0 ? (
          // 섹션별로 그룹핑된 문서 표시
          data.sections.map((section) => (
            <SidebarGroup key={section.name}>
              {/* 섹션 라벨 (클릭 불가, 순수 분류용) */}
              <SidebarGroupLabel className="uppercase text-[10px] tracking-wider font-semibold text-muted-foreground/70">
                {section.name}
              </SidebarGroupLabel>
              <SidebarMenu>
                {section.documents
                  .sort((a, b) => a.order - b.order)
                  .map((node) => (
                    <RootDocumentItem
                      key={node.id}
                      node={node}
                      currentSlug={currentDocSlug}
                    />
                  ))}
              </SidebarMenu>
            </SidebarGroup>
          ))
        ) : data.product && data.documentTree.length > 0 ? (
          // 섹션이 없으면 기존 트리 구조로 표시 (하위 호환)
          <SidebarGroup>
            <SidebarGroupLabel>문서</SidebarGroupLabel>
            <SidebarMenu>
              {data.documentTree
                .sort((a, b) => a.order - b.order)
                .map((node) => (
                  <RootDocumentItem
                    key={node.id}
                    node={node}
                    currentSlug={currentDocSlug}
                  />
                ))}
            </SidebarMenu>
          </SidebarGroup>
        ) : data.product ? (
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton disabled>
                  <span className="text-muted-foreground">
                    문서가 없습니다
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        ) : (
          productSlug &&
          productSlug !== "docs" &&
          productSlug !== "search" && (
            <SidebarGroup>
              <SidebarGroupLabel>
                제품을 찾을 수 없습니다
              </SidebarGroupLabel>
            </SidebarGroup>
          )
        )}
      </SidebarContent>
    </Sidebar>
  );
}
