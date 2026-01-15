/**
 * ProductTabs 컴포넌트 테스트
 *
 * TASK-039 Acceptance Criteria:
 * - AC1: components/navigation/ProductTabs.tsx 생성
 * - AC2: API에서 제품 목록 로드
 * - AC3: 탭 클릭 시 해당 제품의 트리 로드
 * - AC4: 현재 선택 제품 하이라이트
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProductTabs } from "./product-tabs";

// next/navigation mock
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/docs/skuber-plus/getting-started",
}));

/**
 * 테스트용 제품 데이터
 */
const mockProducts = [
  {
    id: "product-1",
    name: "Skuber+ Client",
    slug: "skuber-plus",
    description: "설명1",
    icon: null,
    order: 0,
  },
  {
    id: "product-2",
    name: "Skuber+ Portal",
    slug: "skuber-portal",
    description: "설명2",
    icon: null,
    order: 1,
  },
  {
    id: "product-3",
    name: "Skuber+ HQ",
    slug: "skuber-hq",
    description: "설명3",
    icon: null,
    order: 2,
  },
];

describe("ProductTabs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("ProductTabs 컴포넌트가 렌더링되어야 한다", () => {
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={() => {}}
        />
      );

      expect(screen.getByRole("tablist")).toBeInTheDocument();
    });

    it("제품 목록이 탭으로 표시되어야 한다", () => {
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={() => {}}
        />
      );

      expect(screen.getByText("Skuber+ Client")).toBeInTheDocument();
      expect(screen.getByText("Skuber+ Portal")).toBeInTheDocument();
      expect(screen.getByText("Skuber+ HQ")).toBeInTheDocument();
    });
  });

  describe("AC3: 탭 클릭 시 제품 변경", () => {
    it("탭 클릭 시 onProductChange 콜백이 호출되어야 한다", () => {
      const handleProductChange = vi.fn();
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={handleProductChange}
        />
      );

      const portalTab = screen.getByText("Skuber+ Portal");
      fireEvent.click(portalTab);

      expect(handleProductChange).toHaveBeenCalledWith("skuber-portal");
    });

    it("같은 제품 클릭 시에도 콜백이 호출되어야 한다", () => {
      const handleProductChange = vi.fn();
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={handleProductChange}
        />
      );

      const clientTab = screen.getByText("Skuber+ Client");
      fireEvent.click(clientTab);

      expect(handleProductChange).toHaveBeenCalledWith("skuber-plus");
    });
  });

  describe("AC4: 현재 선택 제품 하이라이트", () => {
    it("현재 선택된 제품 탭이 활성화되어야 한다", () => {
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={() => {}}
        />
      );

      const selectedTab = screen.getByRole("tab", { name: "Skuber+ Client" });
      expect(selectedTab).toHaveAttribute("aria-selected", "true");
    });

    it("선택되지 않은 탭은 비활성화 상태여야 한다", () => {
      render(
        <ProductTabs
          products={mockProducts}
          currentProductSlug="skuber-plus"
          onProductChange={() => {}}
        />
      );

      const unselectedTab = screen.getByRole("tab", { name: "Skuber+ Portal" });
      expect(unselectedTab).toHaveAttribute("aria-selected", "false");
    });
  });

  describe("빈 상태 처리", () => {
    it("제품이 없으면 빈 상태 메시지를 표시해야 한다", () => {
      render(
        <ProductTabs
          products={[]}
          currentProductSlug=""
          onProductChange={() => {}}
        />
      );

      expect(screen.getByText("제품이 없습니다.")).toBeInTheDocument();
    });
  });

  describe("로딩 상태", () => {
    it("로딩 중일 때 스켈레톤을 표시해야 한다", () => {
      render(
        <ProductTabs
          products={[]}
          currentProductSlug=""
          onProductChange={() => {}}
          isLoading
        />
      );

      expect(screen.getByTestId("product-tabs-skeleton")).toBeInTheDocument();
    });
  });
});
