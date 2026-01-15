/**
 * Admin Sidebar 컴포넌트 테스트
 *
 * @vitest-environment jsdom
 * @see TASK-057 - Admin 레이아웃 완성
 */
import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock window.matchMedia
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
}));

// 테스트 전 임포트
import { AdminSidebar } from "./admin-sidebar";

// SidebarProvider wrapper
import { SidebarProvider } from "@/components/ui/sidebar";

describe("AdminSidebar", () => {
  const renderWithProvider = () => {
    return render(
      <SidebarProvider>
        <AdminSidebar />
      </SidebarProvider>
    );
  };

  it("대시보드 링크를 표시한다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /대시보드/i })).toBeInTheDocument();
  });

  it("대시보드 링크가 /admin을 가리킨다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /대시보드/i })).toHaveAttribute(
      "href",
      "/admin"
    );
  });

  it("Skuber+ Client 제품 링크를 표시한다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /Skuber\+ Client$/i })).toBeInTheDocument();
  });

  it("옵저버빌리티 제품 링크를 표시한다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /^옵저버빌리티$/i })).toBeInTheDocument();
  });

  it("옵티마이즈 제품 링크를 표시한다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /^옵티마이즈$/i })).toBeInTheDocument();
  });

  it("제품별 문서 섹션을 표시한다", () => {
    renderWithProvider();
    expect(screen.getByText("제품별 문서")).toBeInTheDocument();
  });

  it("빠른 작업 섹션을 표시한다", () => {
    renderWithProvider();
    expect(screen.getByText("빠른 작업")).toBeInTheDocument();
  });

  it("새 문서 추가 링크들이 있다", () => {
    renderWithProvider();
    expect(screen.getByRole("link", { name: /Skuber\+ Client 문서 추가/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /옵저버빌리티 문서 추가/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /옵티마이즈 문서 추가/i })).toBeInTheDocument();
  });
});
