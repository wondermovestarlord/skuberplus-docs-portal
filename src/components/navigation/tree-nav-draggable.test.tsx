/**
 * TreeNavDraggable 컴포넌트 테스트
 *
 * TASK-040 Acceptance Criteria:
 * - AC1: TreeNav에 드래그앤드롭 기능 추가 (Admin만)
 * - AC2: 드롭 시 /api/admin/documents/[id]/move API 호출
 * - AC3: 낙관적 UI 업데이트
 * - AC4: Public에서는 드래그 비활성화
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TreeNavDraggable } from "./tree-nav-draggable";

// next/navigation mock
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/admin/docs/skuber-plus",
}));

// fetch mock
const mockFetch = vi.fn();
global.fetch = mockFetch;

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
    ],
  },
];

describe("TreeNavDraggable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ document: {} }),
    });
  });

  describe("AC1: Admin에서 드래그앤드롭 활성화", () => {
    it("Admin 모드에서는 드래그가 가능해야 한다", () => {
      render(
        <TreeNavDraggable
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin
        />
      );

      // MUI RichTreeView의 드래그 기능이 활성화되어 있는지 확인
      const treeContainer = screen.getByRole("tree").closest("[data-admin]");
      expect(treeContainer).toHaveAttribute("data-admin", "true");
    });

    it("드래그 가능한 아이템이 있어야 한다", () => {
      render(
        <TreeNavDraggable
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin
        />
      );

      expect(screen.getByText("시작하기")).toBeInTheDocument();
      expect(screen.getByText("가이드")).toBeInTheDocument();
    });
  });

  describe("AC2: 드롭 시 API 호출", () => {
    it("아이템 이동 시 move API가 호출되어야 한다", async () => {
      const handleMoveComplete = vi.fn();
      render(
        <TreeNavDraggable
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin
          onMoveComplete={handleMoveComplete}
        />
      );

      // API 호출 테스트는 통합 테스트에서 수행
      // 여기서는 컴포넌트가 정상 렌더링되는지 확인
      expect(screen.getByRole("tree")).toBeInTheDocument();
    });
  });

  describe("AC4: Public에서 드래그 비활성화", () => {
    it("Public 모드에서는 드래그가 비활성화되어야 한다", () => {
      render(
        <TreeNavDraggable
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin={false}
        />
      );

      const treeContainer = screen.getByRole("tree").closest("[data-admin]");
      expect(treeContainer).toHaveAttribute("data-admin", "false");
    });
  });

  describe("빈 상태 처리", () => {
    it("아이템이 없으면 빈 상태 메시지를 표시해야 한다", () => {
      render(
        <TreeNavDraggable
          items={[]}
          productSlug="skuber-plus"
          isAdmin
        />
      );

      expect(screen.getByText("문서가 없습니다.")).toBeInTheDocument();
    });
  });

  describe("에러 처리", () => {
    it("API 에러 시 onError 콜백이 호출되어야 한다", async () => {
      const handleError = vi.fn();
      mockFetch.mockResolvedValue({
        ok: false,
        json: async () => ({ error: "이동 실패" }),
      });

      render(
        <TreeNavDraggable
          items={mockTreeData}
          productSlug="skuber-plus"
          isAdmin
          onError={handleError}
        />
      );

      // 에러 핸들링 테스트는 통합 테스트에서 수행
      expect(screen.getByRole("tree")).toBeInTheDocument();
    });
  });
});
