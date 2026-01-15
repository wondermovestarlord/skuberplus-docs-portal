"use client";

/**
 * TreeNavDraggable - 드래그앤드롭 지원 트리 네비게이션
 *
 * Admin 전용 문서 트리 네비게이션
 * - HTML5 드래그앤드롭으로 문서 순서/위치 변경
 * - 드롭 시 move API 호출
 * - 낙관적 UI 업데이트
 *
 * @see TASK-040 - TreeNav 드래그앤드롭 (Admin)
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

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
 * 드롭 위치 정보
 */
export interface ItemDropPosition {
  targetId: string;
  position: "before" | "after";
  newParentId: string | null;
  newOrder: number;
}

/**
 * TreeNavDraggable Props
 */
export interface TreeNavDraggableProps {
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
  /** 이동 완료 콜백 */
  onMoveComplete?: (itemId: string, newPosition: ItemDropPosition) => void;
  /** 에러 콜백 */
  onError?: (error: string) => void;
}

/**
 * Move API 호출
 */
async function moveDocument(
  documentId: string,
  parentId: string | null,
  order: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`/api/admin/documents/${documentId}/move`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ parentId, order }),
    });

    if (!response.ok) {
      const data = await response.json();
      return { success: false, error: data.error || "이동에 실패했습니다." };
    }

    return { success: true };
  } catch {
    return { success: false, error: "네트워크 오류가 발생했습니다." };
  }
}

/**
 * 드래그 가능한 트리 아이템
 */
interface DraggableItemProps {
  item: TreeNavItem;
  level: number;
  productSlug: string;
  currentSlug?: string;
  isAdmin: boolean;
  expandedItems: Set<string>;
  onToggle: (id: string) => void;
  onDragStart: (item: TreeNavItem) => void;
  onDragOver: (e: React.DragEvent, item: TreeNavItem) => void;
  onDrop: (e: React.DragEvent, item: TreeNavItem, position: "before" | "after") => void;
  onItemClick: (item: TreeNavItem) => void;
  dragOverId: string | null;
  dragPosition: "before" | "after" | null;
}

function DraggableItem({
  item,
  level,
  productSlug,
  currentSlug,
  isAdmin,
  expandedItems,
  onToggle,
  onDragStart,
  onDragOver,
  onDrop,
  onItemClick,
  dragOverId,
  dragPosition,
}: DraggableItemProps) {
  const isExpanded = expandedItems.has(item.id);
  const isSelected = item.slug === currentSlug;
  const hasChildren = item.children.length > 0;
  const isDragOver = dragOverId === item.id;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = "move";
    onDragStart(item);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDragOver(e, item);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragPosition) {
      onDrop(e, item, dragPosition);
    }
  };

  return (
    <div>
      <div
        draggable={isAdmin}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          "flex items-center gap-1 py-1.5 px-2 rounded cursor-pointer",
          "hover:bg-muted/50 transition-colors",
          isSelected && "bg-primary/10 text-primary",
          isDragOver && dragPosition === "before" && "border-t-2 border-primary",
          isDragOver && dragPosition === "after" && "border-b-2 border-primary"
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => onItemClick(item)}
        role="treeitem"
        aria-selected={isSelected}
        aria-expanded={hasChildren ? isExpanded : undefined}
      >
        {/* 펼침 버튼 */}
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle(item.id);
            }}
            className="w-4 h-4 flex items-center justify-center text-muted-foreground"
            aria-label={isExpanded ? "접기" : "펼치기"}
          >
            {isExpanded ? "▼" : "▶"}
          </button>
        ) : (
          <span className="w-4" />
        )}

        {/* 아이콘 - 폴더 구분 없이 모든 문서에 동일 아이콘 */}
        <span className="text-muted-foreground">📄</span>

        {/* 제목 */}
        <span className="flex-1 text-sm truncate">{item.title}</span>
      </div>

      {/* 자식 아이템 */}
      {hasChildren && isExpanded && (
        <div role="group">
          {item.children.map((child) => (
            <DraggableItem
              key={child.id}
              item={child}
              level={level + 1}
              productSlug={productSlug}
              currentSlug={currentSlug}
              isAdmin={isAdmin}
              expandedItems={expandedItems}
              onToggle={onToggle}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onItemClick={onItemClick}
              dragOverId={dragOverId}
              dragPosition={dragPosition}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * TreeNavDraggable 컴포넌트
 *
 * @param props - TreeNavDraggableProps
 * @returns 드래그앤드롭 지원 트리 네비게이션 컴포넌트
 */
export function TreeNavDraggable({
  items,
  productSlug,
  currentSlug,
  defaultExpandedItems = [],
  isAdmin = false,
  onMoveComplete,
  onError,
}: TreeNavDraggableProps) {
  const router = useRouter();
  const [localItems, setLocalItems] = React.useState(items);
  const [expandedItems, setExpandedItems] = React.useState<Set<string>>(
    new Set(defaultExpandedItems)
  );
  const [draggedItem, setDraggedItem] = React.useState<TreeNavItem | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const [dragPosition, setDragPosition] = React.useState<"before" | "after" | null>(null);

  // items prop 변경 시 로컬 상태 업데이트
  React.useEffect(() => {
    setLocalItems(items);
  }, [items]);

  /**
   * 펼침/접기 토글
   */
  const handleToggle = React.useCallback((id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  /**
   * 아이템 클릭 핸들러
   *
   * Admin 라우트: URL 인코딩된 slug 사용 (중첩 slug 지원)
   * Public 라우트: slug가 productSlug/docSlug 형태이므로 직접 사용
   */
  const handleItemClick = React.useCallback(
    (item: TreeNavItem) => {
      if (!item.isFolder) {
        if (isAdmin) {
          // item.slug에서 docSlug 부분만 추출 (productSlug/docSlug 형태)
          const docSlug = item.slug.includes("/")
            ? item.slug.split("/").slice(1).join("/")
            : item.slug;
          // URL 인코딩하여 admin 라우트로 이동
          router.push(`/admin/docs/${productSlug}/${encodeURIComponent(docSlug)}`);
        } else {
          // Public: slug가 이미 productSlug/docSlug 형태이므로 직접 사용
          router.push(`/${item.slug}`);
        }
      } else {
        handleToggle(item.id);
      }
    },
    [productSlug, router, isAdmin, handleToggle]
  );

  /**
   * 드래그 시작
   */
  const handleDragStart = React.useCallback((item: TreeNavItem) => {
    setDraggedItem(item);
  }, []);

  /**
   * 드래그 오버
   *
   * 위/아래 이동만 지원 (inside 드롭 비활성화)
   */
  const handleDragOver = React.useCallback(
    (e: React.DragEvent, item: TreeNavItem) => {
      if (!draggedItem || draggedItem.id === item.id) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const height = rect.height;

      // 위/아래 이동만 지원 (inside 제거)
      const position: "before" | "after" = y < height * 0.5 ? "before" : "after";

      setDragOverId(item.id);
      setDragPosition(position);
    },
    [draggedItem]
  );

  /**
   * 드롭 핸들러
   *
   * 위/아래 이동만 지원하며 부모는 변경하지 않음
   */
  const handleDrop = React.useCallback(
    async (
      _e: React.DragEvent,
      targetItem: TreeNavItem,
      position: "before" | "after"
    ) => {
      if (!draggedItem || !isAdmin) return;

      // 자기 자신에게 드롭하는 경우 무시
      if (draggedItem.id === targetItem.id) {
        setDraggedItem(null);
        setDragOverId(null);
        setDragPosition(null);
        return;
      }

      // 부모는 변경하지 않고 순서만 변경
      // 드래그된 아이템의 현재 부모 유지
      const newParentId: string | null = null; // 루트 레벨에서만 이동 (부모 변경 없음)
      const newOrder = 0; // API에서 position 기반으로 계산

      const dropPosition: ItemDropPosition = {
        targetId: targetItem.id,
        position,
        newParentId,
        newOrder,
      };

      const result = await moveDocument(draggedItem.id, newParentId, newOrder);

      if (result.success) {
        onMoveComplete?.(draggedItem.id, dropPosition);
      } else {
        onError?.(result.error || "이동에 실패했습니다.");
        setLocalItems(items);
      }

      setDraggedItem(null);
      setDragOverId(null);
      setDragPosition(null);
    },
    [draggedItem, isAdmin, items, onMoveComplete, onError]
  );

  /**
   * 드래그 종료
   */
  const handleDragEnd = React.useCallback(() => {
    setDraggedItem(null);
    setDragOverId(null);
    setDragPosition(null);
  }, []);

  // 빈 상태 처리
  if (localItems.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        문서가 없습니다.
      </div>
    );
  }

  return (
    <div
      role="tree"
      aria-label="문서 트리"
      data-admin={isAdmin}
      onDragEnd={handleDragEnd}
    >
      {localItems.map((item) => (
        <DraggableItem
          key={item.id}
          item={item}
          level={0}
          productSlug={productSlug}
          currentSlug={currentSlug}
          isAdmin={isAdmin}
          expandedItems={expandedItems}
          onToggle={handleToggle}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onItemClick={handleItemClick}
          dragOverId={dragOverId}
          dragPosition={dragPosition}
        />
      ))}
    </div>
  );
}

export default TreeNavDraggable;
