"use client";

/**
 * TreeNav - 문서 트리 네비게이션 컴포넌트
 *
 * MUI X RichTreeView를 사용한 문서 트리 네비게이션
 * - 문서/폴더 계층 구조 표시
 * - 클릭 시 해당 문서로 라우팅
 * - 접기/펼치기 기능
 * - 현재 문서 하이라이트
 *
 * @see TASK-038 - TreeNav 컴포넌트 (읽기 전용)
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { RichTreeView } from "@mui/x-tree-view/RichTreeView";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/**
 * 트리 아이템 타입
 */
export interface TreeNavItem {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
  children: TreeNavItem[];
}

/**
 * RichTreeView용 아이템 타입
 */
interface RichTreeViewItem {
  id: string;
  label: string;
  slug: string;
  isFolder: boolean;
  children?: RichTreeViewItem[];
}

/**
 * TreeNav Props
 */
export interface TreeNavProps {
  /** 트리 아이템 목록 */
  items: TreeNavItem[];
  /** 제품 slug (라우팅용) */
  productSlug: string;
  /** 현재 선택된 문서 slug */
  currentSlug?: string;
  /** 기본 펼쳐진 아이템 ID 목록 */
  defaultExpandedItems?: string[];
  /** Admin 모드 여부 */
  isAdmin?: boolean;
  /** 아이템 클릭 콜백 (Admin 모드) */
  onItemClick?: (item: TreeNavItem) => void;
}

/**
 * TreeNavItem을 RichTreeView 형식으로 변환
 */
function convertToRichTreeViewItems(items: TreeNavItem[]): RichTreeViewItem[] {
  return items.map((item) => ({
    id: item.id,
    label: item.title,
    slug: item.slug,
    isFolder: item.isFolder,
    children:
      item.children.length > 0
        ? convertToRichTreeViewItems(item.children)
        : undefined,
  }));
}

/**
 * 특정 slug를 가진 아이템의 ID 찾기
 */
function findItemIdBySlug(items: TreeNavItem[], slug: string): string | null {
  for (const item of items) {
    if (item.slug === slug) {
      return item.id;
    }
    if (item.children.length > 0) {
      const found = findItemIdBySlug(item.children, slug);
      if (found) return found;
    }
  }
  return null;
}

/**
 * ID로 아이템 찾기 (flat하게)
 */
function findItemById(
  items: RichTreeViewItem[],
  id: string
): RichTreeViewItem | null {
  for (const item of items) {
    if (item.id === id) {
      return item;
    }
    if (item.children) {
      const found = findItemById(item.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * TreeNav 컴포넌트
 *
 * @param props - TreeNavProps
 * @returns 문서 트리 네비게이션 컴포넌트
 */
export function TreeNav({
  items,
  productSlug,
  currentSlug,
  defaultExpandedItems = [],
  isAdmin = false,
}: TreeNavProps) {
  const router = useRouter();
  const richTreeViewItems = React.useMemo(
    () => convertToRichTreeViewItems(items),
    [items]
  );

  // 현재 slug에 해당하는 아이템 ID
  const selectedItemId = React.useMemo(() => {
    if (!currentSlug) return null;
    return findItemIdBySlug(items, currentSlug);
  }, [currentSlug, items]);

  /**
   * 아이템 클릭 핸들러
   *
   * slug는 이미 productSlug/docSlug 형태로 저장됨
   * 예: skuber-client/installation/requirements
   * → /{item.slug} 형태로 라우팅
   */
  const handleItemClick = React.useCallback(
    (_event: React.SyntheticEvent, itemId: string) => {
      const item = findItemById(richTreeViewItems, itemId);
      if (item && !item.isFolder) {
        // slug가 productSlug/docSlug 형태이므로 직접 사용
        router.push(`/${item.slug}`);
      }
    },
    [richTreeViewItems, router]
  );

  // 빈 상태 처리
  if (items.length === 0) {
    return (
      <Box
        sx={{
          p: 2,
          textAlign: "center",
          color: "text.secondary",
        }}
      >
        <Typography variant="body2">문서가 없습니다.</Typography>
      </Box>
    );
  }

  return (
    <Box data-admin={isAdmin}>
      <RichTreeView
        items={richTreeViewItems}
        defaultExpandedItems={defaultExpandedItems}
        selectedItems={selectedItemId || undefined}
        onItemClick={handleItemClick}
        sx={{
          "& .MuiTreeItem-content": {
            borderRadius: 1,
            py: 0.5,
            px: 1,
            mb: 0.25,
          },
          "& .MuiTreeItem-label": {
            fontSize: "0.875rem",
          },
        }}
      />
    </Box>
  );
}

export default TreeNav;
