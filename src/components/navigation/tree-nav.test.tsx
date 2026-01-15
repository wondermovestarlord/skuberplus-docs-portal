/**
 * TreeNav 컴포넌트 테스트
 *
 * TASK-038 Acceptance Criteria:
 * - AC1: components/navigation/TreeNav.tsx 생성
 * - AC2: RichTreeView 컴포넌트 사용
 * - AC3: 문서 클릭 시 해당 페이지로 라우팅
 * - AC4: 접기/펼치기 기능
 * - AC5: 현재 문서 하이라이트
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TreeNav } from "./tree-nav";

// next/navigation mock
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/docs/skuber-plus/getting-started",
}));

/**
 * 테스트용 트리 데이터
 */
const mockTreeData = [
  {
    id: "doc-1",
    title: "시작하기",
    slug: "getting-started",
    isFolder: false,
    children: [],
  },
  {
    id: "folder-1",
    title: "가이드",
    slug: "guides",
    isFolder: true,
    children: [
      {
        id: "doc-2",
        title: "설치 방법",
        slug: "installation",
        isFolder: false,
        children: [],
      },
      {
        id: "doc-3",
        title: "설정",
        slug: "configuration",
        isFolder: false,
        children: [],
      },
    ],
  },
  {
    id: "folder-2",
    title: "API 레퍼런스",
    slug: "api-reference",
    isFolder: true,
    children: [
      {
        id: "doc-4",
        title: "인증",
        slug: "authentication",
        isFolder: false,
        children: [],
      },
    ],
  },
];

describe("TreeNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("TreeNav 컴포넌트가 렌더링되어야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
        />
      );

      expect(screen.getByRole("tree")).toBeInTheDocument();
    });

    it("트리 아이템들이 표시되어야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
        />
      );

      expect(screen.getByText("시작하기")).toBeInTheDocument();
      expect(screen.getByText("가이드")).toBeInTheDocument();
      expect(screen.getByText("API 레퍼런스")).toBeInTheDocument();
    });
  });

  describe("AC3: 문서 클릭 시 라우팅", () => {
    it("문서 클릭 시 해당 페이지로 이동해야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
        />
      );

      const docItem = screen.getByText("시작하기");
      fireEvent.click(docItem);

      expect(mockPush).toHaveBeenCalledWith("/docs/skuber-plus/getting-started");
    });

    it("폴더 클릭 시 라우팅하지 않아야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
        />
      );

      const folderItem = screen.getByText("가이드");
      fireEvent.click(folderItem);

      // 폴더 클릭은 펼치기/접기만 하고 라우팅하지 않음
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe("AC4: 접기/펼치기 기능", () => {
    it("폴더를 펼치면 하위 문서가 표시되어야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
          defaultExpandedItems={["folder-1"]}
        />
      );

      // 폴더가 펼쳐진 상태에서 하위 문서 확인
      expect(screen.getByText("설치 방법")).toBeInTheDocument();
      expect(screen.getByText("설정")).toBeInTheDocument();
    });
  });

  describe("AC5: 현재 문서 하이라이트", () => {
    it("현재 경로에 해당하는 문서가 선택 상태여야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
          currentSlug="getting-started"
        />
      );

      // 현재 문서가 선택된 상태인지 확인 (MUI TreeItem의 선택 상태)
      const currentItem = screen.getByText("시작하기");
      // MUI v8에서는 Mui-selected 클래스를 사용
      const treeItemContent = currentItem.closest(".MuiTreeItem-content");
      expect(treeItemContent).toHaveClass("Mui-selected");
    });
  });

  describe("빈 상태 처리", () => {
    it("아이템이 없으면 빈 상태 메시지를 표시해야 한다", () => {
      render(
        <TreeNav
          items={[]}
          productSlug="skuber-plus"
        />
      );

      expect(screen.getByText("문서가 없습니다.")).toBeInTheDocument();
    });
  });

  describe("Admin 모드", () => {
    it("Admin 모드에서는 편집 가능 상태여야 한다", () => {
      render(
        <TreeNav
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin
        />
      );

      // Admin 모드 확인 (data-admin 속성)
      const treeContainer = screen.getByRole("tree").closest("[data-admin]");
      expect(treeContainer).toHaveAttribute("data-admin", "true");
    });
  });
});
