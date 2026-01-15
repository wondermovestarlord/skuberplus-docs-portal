/**
 * Admin 제품별 문서 목록 페이지 테스트
 *
 * @vitest-environment jsdom
 * @see TASK-055 - Admin 제품별 문서 목록 페이지
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => ({ productSlug: "test-product" }),
  useRouter: () => ({ push: mockPush }),
}));

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// 테스트 전 임포트
import AdminProductDocsPage from "./page";

describe("AdminProductDocsPage", () => {
  const mockProduct = {
    id: "product-1",
    name: "테스트 제품",
    slug: "test-product",
    description: "테스트 제품 설명",
  };

  const mockDocuments = [
    {
      id: "doc-1",
      title: "시작하기",
      slug: "getting-started",
      status: "published",
      order: 1,
      parentId: null,
      updatedAt: "2025-01-15T00:00:00Z",
    },
    {
      id: "doc-2",
      title: "설치 가이드",
      slug: "installation",
      status: "draft",
      order: 2,
      parentId: null,
      updatedAt: "2025-01-14T00:00:00Z",
    },
    {
      id: "doc-3",
      title: "설정 방법",
      slug: "configuration",
      status: "published",
      order: 1,
      parentId: "doc-1",
      updatedAt: "2025-01-13T00:00:00Z",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        product: mockProduct,
        documents: mockDocuments,
      }),
    });
  });

  it("로딩 상태를 표시한다", () => {
    // fetch가 완료되기 전까지 로딩 표시
    mockFetch.mockImplementation(
      () => new Promise(() => {}) // 영원히 대기
    );

    render(<AdminProductDocsPage />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("제품 정보를 헤더에 표시한다", async () => {
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      // h1 태그에서 제품 이름 확인
      expect(screen.getByRole("heading", { name: "테스트 제품" })).toBeInTheDocument();
    });
  });

  it("문서 목록을 표시한다", async () => {
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByText("시작하기")).toBeInTheDocument();
      expect(screen.getByText("설치 가이드")).toBeInTheDocument();
    });
  });

  it("문서 상태(published/draft)를 표시한다", async () => {
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      // 게시됨은 2개 (시작하기, 설정 방법), 임시저장은 1개 (설치 가이드)
      expect(screen.getAllByText("게시됨").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("임시저장").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("새 문서 추가 버튼이 있다", async () => {
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /새 문서/i })).toBeInTheDocument();
    });
  });

  it("새 문서 추가 버튼 클릭 시 생성 페이지로 이동한다", async () => {
    const user = userEvent.setup();
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /새 문서/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /새 문서/i }));

    expect(mockPush).toHaveBeenCalledWith("/admin/docs/test-product/new");
  });

  it("문서 클릭 시 편집 페이지로 이동한다", async () => {
    const user = userEvent.setup();
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByText("시작하기")).toBeInTheDocument();
    });

    await user.click(screen.getByText("시작하기"));

    expect(mockPush).toHaveBeenCalledWith("/admin/docs/test-product/getting-started");
  });

  it("관리자 대시보드로 돌아가는 링크가 있다", async () => {
    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /관리자/i })).toBeInTheDocument();
    });
  });

  it("에러 발생 시 에러 메시지를 표시한다", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByText(/오류가 발생했습니다/i)).toBeInTheDocument();
    });
  });

  it("제품을 찾을 수 없을 때 404 메시지를 표시한다", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
    });

    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByText(/제품을 찾을 수 없습니다/i)).toBeInTheDocument();
    });
  });

  it("문서가 없을 때 빈 상태 메시지를 표시한다", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        product: mockProduct,
        documents: [],
      }),
    });

    render(<AdminProductDocsPage />);

    await waitFor(() => {
      expect(screen.getByText(/문서가 없습니다/i)).toBeInTheDocument();
    });
  });
});
