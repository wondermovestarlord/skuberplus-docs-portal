/**
 * Admin 대시보드 페이지 테스트
 *
 * @vitest-environment jsdom
 * @see TASK-056 - Admin 대시보드 페이지
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// 테스트 전 임포트
import AdminDashboardPage from "./page";

describe("AdminDashboardPage", () => {
  const mockProducts = [
    {
      id: "product-1",
      name: "Skuber+ Client",
      slug: "skuber-client",
      description: "Kubernetes 클라이언트 솔루션",
      _count: { documents: 10 },
    },
    {
      id: "product-2",
      name: "옵저버빌리티",
      slug: "observability",
      description: "모니터링 및 로깅 솔루션",
      _count: { documents: 5 },
    },
    {
      id: "product-3",
      name: "옵티마이즈",
      slug: "optimize",
      description: "비용 최적화 솔루션",
      _count: { documents: 3 },
    },
  ];

  const mockStats = {
    totalDocuments: 18,
    publishedDocuments: 15,
    draftDocuments: 3,
    recentUpdates: 5,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        products: mockProducts,
        stats: mockStats,
      }),
    });
  });

  it("로딩 상태를 표시한다", () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));

    render(<AdminDashboardPage />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("대시보드 제목을 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /관리자 대시보드/i })).toBeInTheDocument();
    });
  });

  it("제품 목록을 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Skuber+ Client")).toBeInTheDocument();
      expect(screen.getByText("옵저버빌리티")).toBeInTheDocument();
      expect(screen.getByText("옵티마이즈")).toBeInTheDocument();
    });
  });

  it("각 제품의 문서 수를 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/10개 문서/i)).toBeInTheDocument();
      expect(screen.getByText(/5개 문서/i)).toBeInTheDocument();
      expect(screen.getByText(/3개 문서/i)).toBeInTheDocument();
    });
  });

  it("전체 통계를 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/전체 문서/i)).toBeInTheDocument();
      expect(screen.getByText("18")).toBeInTheDocument();
    });
  });

  it("게시된 문서 수를 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/게시됨/i)).toBeInTheDocument();
      expect(screen.getByText("15")).toBeInTheDocument();
    });
  });

  it("임시저장 문서 수를 표시한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/임시저장/i)).toBeInTheDocument();
      expect(screen.getByText("3")).toBeInTheDocument();
    });
  });

  it("제품 카드 클릭 시 해당 제품 페이지로 이동한다", async () => {
    render(<AdminDashboardPage />);

    await waitFor(() => {
      const skuberLink = screen.getByRole("link", { name: /Skuber\+ Client/i });
      expect(skuberLink).toHaveAttribute("href", "/admin/docs/skuber-client");
    });
  });

  it("에러 발생 시 에러 메시지를 표시한다", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/오류가 발생했습니다/i)).toBeInTheDocument();
    });
  });

  it("제품이 없을 때 빈 상태 메시지를 표시한다", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        products: [],
        stats: { totalDocuments: 0, publishedDocuments: 0, draftDocuments: 0, recentUpdates: 0 },
      }),
    });

    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/제품이 없습니다/i)).toBeInTheDocument();
    });
  });
});
