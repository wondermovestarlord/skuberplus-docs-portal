"use client";

/**
 * TreeContextMenu - 트리 아이템 컨텍스트 메뉴
 *
 * Admin 전용 우클릭 메뉴
 * - 새 문서 생성
 * - 이름 변경
 * - 삭제
 *
 * @see TASK-041 - TreeNav 컨텍스트 메뉴 (Admin)
 */
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * 메뉴 아이템 타입
 */
export interface ContextMenuItem {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
}

/**
 * 메뉴 위치
 */
export interface MenuPosition {
  x: number;
  y: number;
}

/**
 * TreeContextMenu Props
 */
export interface TreeContextMenuProps {
  /** 선택된 아이템 */
  item: ContextMenuItem;
  /** 부모 ID (문서인 경우 새 문서 생성 시 사용) */
  parentId?: string;
  /** 메뉴 열림 상태 */
  isOpen: boolean;
  /** 메뉴 위치 */
  position: MenuPosition;
  /** 닫기 콜백 */
  onClose: () => void;
  /** 새 문서 생성 콜백 */
  onNewDocument: (parentId: string | null) => void;
  /** 이름 변경 콜백 */
  onRename: (id: string, currentTitle: string) => void;
  /** 삭제 콜백 */
  onDelete: (id: string, title: string) => void;
}

/**
 * 메뉴 아이템 버튼
 */
interface MenuItemButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  variant?: "default" | "danger";
}

function MenuItemButton({
  onClick,
  children,
  variant = "default",
}: MenuItemButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full px-3 py-2 text-left text-sm transition-colors",
        "focus:outline-none focus:bg-muted",
        variant === "danger"
          ? "text-destructive hover:bg-destructive/10"
          : "text-foreground hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

/**
 * TreeContextMenu 컴포넌트
 *
 * @param props - TreeContextMenuProps
 * @returns 컨텍스트 메뉴 컴포넌트
 */
export function TreeContextMenu({
  item,
  parentId,
  isOpen,
  position,
  onClose,
  onNewDocument,
  onRename,
  onDelete,
}: TreeContextMenuProps) {
  const menuRef = React.useRef<HTMLDivElement>(null);

  /**
   * 외부 클릭 및 ESC 키 감지
   */
  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // 닫힌 상태
  if (!isOpen) {
    return null;
  }

  /**
   * 새 문서 생성 핸들러
   */
  const handleNewDocument = () => {
    // 폴더면 해당 폴더 아래에, 문서면 부모 폴더 아래에
    const targetParentId = item.isFolder ? item.id : parentId || null;
    onNewDocument(targetParentId);
    onClose();
  };

  /**
   * 이름 변경 핸들러
   */
  const handleRename = () => {
    onRename(item.id, item.title);
    onClose();
  };

  /**
   * 삭제 핸들러
   */
  const handleDelete = () => {
    onDelete(item.id, item.title);
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className={cn(
        "fixed z-50 min-w-[160px]",
        "bg-popover text-popover-foreground",
        "border border-border rounded-md shadow-md",
        "py-1"
      )}
      style={{
        left: position.x,
        top: position.y,
      }}
      role="menu"
      aria-label="컨텍스트 메뉴"
    >
      <MenuItemButton onClick={handleNewDocument}>새 문서</MenuItemButton>
      <MenuItemButton onClick={handleRename}>이름 변경</MenuItemButton>
      <div className="h-px bg-border my-1" role="separator" />
      <MenuItemButton onClick={handleDelete} variant="danger">
        삭제
      </MenuItemButton>
    </div>
  );
}

export default TreeContextMenu;
