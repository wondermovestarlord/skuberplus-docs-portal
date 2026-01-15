/**
 * TreeContextMenu 컴포넌트 테스트
 *
 * TASK-041 Acceptance Criteria:
 * - AC1: 트리 아이템 우클릭 시 메뉴 표시
 * - AC2: "새 문서" - 해당 폴더 하위에 문서 생성
 * - AC3: "이름 변경" - 인라인 편집 또는 다이얼로그
 * - AC4: "삭제" - 확인 다이얼로그 후 삭제
 * - AC5: Public에서는 컨텍스트 메뉴 없음
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TreeContextMenu } from "./tree-context-menu";

/**
 * 테스트용 아이템 데이터
 */
const mockItem = {
  id: "doc-1",
  title: "시작하기",
  slug: "getting-started",
  isFolder: false,
};

const mockFolderItem = {
  id: "folder-1",
  title: "가이드",
  slug: "guides",
  isFolder: true,
};

describe("TreeContextMenu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컨텍스트 메뉴 표시", () => {
    it("메뉴가 열린 상태에서 메뉴 아이템들이 표시되어야 한다", () => {
      render(
        <TreeContextMenu
          item={mockItem}
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={() => {}}
          onRename={() => {}}
          onDelete={() => {}}
        />
      );

      expect(screen.getByText("새 문서")).toBeInTheDocument();
      expect(screen.getByText("이름 변경")).toBeInTheDocument();
      expect(screen.getByText("삭제")).toBeInTheDocument();
    });

    it("닫힌 상태에서는 메뉴가 표시되지 않아야 한다", () => {
      render(
        <TreeContextMenu
          item={mockItem}
          isOpen={false}
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={() => {}}
          onRename={() => {}}
          onDelete={() => {}}
        />
      );

      expect(screen.queryByText("새 문서")).not.toBeInTheDocument();
    });
  });

  describe("AC2: 새 문서 생성", () => {
    it('"새 문서" 클릭 시 onNewDocument 콜백이 호출되어야 한다', () => {
      const handleNewDocument = vi.fn();
      render(
        <TreeContextMenu
          item={mockFolderItem}
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={handleNewDocument}
          onRename={() => {}}
          onDelete={() => {}}
        />
      );

      fireEvent.click(screen.getByText("새 문서"));
      expect(handleNewDocument).toHaveBeenCalledWith(mockFolderItem.id);
    });

    it("폴더가 아닌 경우 부모 ID로 호출되어야 한다", () => {
      const handleNewDocument = vi.fn();
      render(
        <TreeContextMenu
          item={mockItem}
          parentId="folder-1"
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={handleNewDocument}
          onRename={() => {}}
          onDelete={() => {}}
        />
      );

      fireEvent.click(screen.getByText("새 문서"));
      expect(handleNewDocument).toHaveBeenCalledWith("folder-1");
    });
  });

  describe("AC3: 이름 변경", () => {
    it('"이름 변경" 클릭 시 onRename 콜백이 호출되어야 한다', () => {
      const handleRename = vi.fn();
      render(
        <TreeContextMenu
          item={mockItem}
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={() => {}}
          onRename={handleRename}
          onDelete={() => {}}
        />
      );

      fireEvent.click(screen.getByText("이름 변경"));
      expect(handleRename).toHaveBeenCalledWith(mockItem.id, mockItem.title);
    });
  });

  describe("AC4: 삭제", () => {
    it('"삭제" 클릭 시 onDelete 콜백이 호출되어야 한다', () => {
      const handleDelete = vi.fn();
      render(
        <TreeContextMenu
          item={mockItem}
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={() => {}}
          onNewDocument={() => {}}
          onRename={() => {}}
          onDelete={handleDelete}
        />
      );

      fireEvent.click(screen.getByText("삭제"));
      expect(handleDelete).toHaveBeenCalledWith(mockItem.id, mockItem.title);
    });
  });

  describe("메뉴 닫기", () => {
    it("메뉴 외부 클릭 시 onClose 콜백이 호출되어야 한다", () => {
      const handleClose = vi.fn();
      render(
        <TreeContextMenu
          item={mockItem}
          isOpen
          position={{ x: 100, y: 100 }}
          onClose={handleClose}
          onNewDocument={() => {}}
          onRename={() => {}}
          onDelete={() => {}}
        />
      );

      // Escape 키로 닫기
      fireEvent.keyDown(document, { key: "Escape" });
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
