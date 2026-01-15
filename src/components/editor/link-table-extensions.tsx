"use client";

/**
 * LinkTableExtensions - 링크 및 테이블 확장
 *
 * TipTap 에디터용 링크/테이블 확장 기능
 * - 링크 삽입/편집 다이얼로그
 * - 테이블 삽입 다이얼로그
 *
 * @see TASK-047 - 링크/테이블 확장
 */
import * as React from "react";
import { Link } from "@tiptap/extension-link";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { cn } from "@/lib/utils";

/**
 * Link Extension 설정
 */
export const LinkExtension = Link.configure({
  openOnClick: false,
  autolink: true,
  defaultProtocol: "https",
  HTMLAttributes: {
    class: "text-primary underline hover:text-primary/80",
  },
});

/**
 * Table Extension 설정
 */
export const TableExtension = Table.configure({
  resizable: true,
  HTMLAttributes: {
    class: "border-collapse table-auto w-full",
  },
});

export const TableRowExtension = TableRow;

export const TableCellExtension = TableCell.configure({
  HTMLAttributes: {
    class: "border border-border p-2",
  },
});

export const TableHeaderExtension = TableHeader.configure({
  HTMLAttributes: {
    class: "border border-border p-2 bg-muted font-medium",
  },
});

/**
 * LinkDialog Props
 */
export interface LinkDialogProps {
  /** 다이얼로그 열림 상태 */
  isOpen: boolean;
  /** 초기 URL 값 */
  initialUrl?: string;
  /** 닫기 콜백 */
  onClose: () => void;
  /** 제출 콜백 */
  onSubmit: (url: string) => void;
}

/**
 * LinkDialog 컴포넌트
 *
 * 링크 삽입/편집을 위한 다이얼로그
 *
 * @param props - LinkDialogProps
 * @returns 링크 다이얼로그 컴포넌트
 */
export function LinkDialog({
  isOpen,
  initialUrl = "",
  onClose,
  onSubmit,
}: LinkDialogProps) {
  const [url, setUrl] = React.useState(initialUrl);

  // initialUrl 변경 시 상태 업데이트
  React.useEffect(() => {
    setUrl(initialUrl);
  }, [initialUrl]);

  // 다이얼로그 열릴 때 초기화
  React.useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl);
    }
  }, [isOpen, initialUrl]);

  /**
   * 폼 제출 핸들러
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url.trim());
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* 다이얼로그 */}
      <div className="relative z-10 bg-background rounded-lg shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">링크 삽입</h2>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="link-url" className="block text-sm font-medium mb-1">
              URL
            </label>
            <input
              id="link-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://"
              className={cn(
                "w-full px-3 py-2 border border-input rounded-md",
                "focus:outline-none focus:ring-2 focus:ring-ring"
              )}
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={cn(
                "px-4 py-2 rounded-md text-sm",
                "hover:bg-muted transition-colors"
              )}
            >
              취소
            </button>
            <button
              type="submit"
              className={cn(
                "px-4 py-2 rounded-md text-sm",
                "bg-primary text-primary-foreground",
                "hover:bg-primary/90 transition-colors"
              )}
            >
              삽입
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * 테이블 크기 정보
 */
export interface TableSize {
  rows: number;
  cols: number;
}

/**
 * TableInsertDialog Props
 */
export interface TableInsertDialogProps {
  /** 다이얼로그 열림 상태 */
  isOpen: boolean;
  /** 닫기 콜백 */
  onClose: () => void;
  /** 제출 콜백 */
  onSubmit: (size: TableSize) => void;
}

/**
 * TableInsertDialog 컴포넌트
 *
 * 테이블 삽입을 위한 다이얼로그
 *
 * @param props - TableInsertDialogProps
 * @returns 테이블 삽입 다이얼로그 컴포넌트
 */
export function TableInsertDialog({
  isOpen,
  onClose,
  onSubmit,
}: TableInsertDialogProps) {
  const [rows, setRows] = React.useState(3);
  const [cols, setCols] = React.useState(3);

  // 다이얼로그 열릴 때 초기화
  React.useEffect(() => {
    if (isOpen) {
      setRows(3);
      setCols(3);
    }
  }, [isOpen]);

  /**
   * 폼 제출 핸들러
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ rows, cols });
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* 다이얼로그 */}
      <div className="relative z-10 bg-background rounded-lg shadow-lg p-6 w-full max-w-sm">
        <h2 className="text-lg font-semibold mb-4">테이블 삽입</h2>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="table-rows" className="block text-sm font-medium mb-1">
                행 수
              </label>
              <input
                id="table-rows"
                type="number"
                min={1}
                max={20}
                value={rows}
                onChange={(e) => setRows(parseInt(e.target.value) || 1)}
                className={cn(
                  "w-full px-3 py-2 border border-input rounded-md",
                  "focus:outline-none focus:ring-2 focus:ring-ring"
                )}
              />
            </div>
            <div>
              <label htmlFor="table-cols" className="block text-sm font-medium mb-1">
                열 수
              </label>
              <input
                id="table-cols"
                type="number"
                min={1}
                max={10}
                value={cols}
                onChange={(e) => setCols(parseInt(e.target.value) || 1)}
                className={cn(
                  "w-full px-3 py-2 border border-input rounded-md",
                  "focus:outline-none focus:ring-2 focus:ring-ring"
                )}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={cn(
                "px-4 py-2 rounded-md text-sm",
                "hover:bg-muted transition-colors"
              )}
            >
              취소
            </button>
            <button
              type="submit"
              className={cn(
                "px-4 py-2 rounded-md text-sm",
                "bg-primary text-primary-foreground",
                "hover:bg-primary/90 transition-colors"
              )}
            >
              삽입
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default { LinkDialog, TableInsertDialog };
