/**
 * Header 컴포넌트 테스트
 *
 * TDD RED → GREEN → REFACTOR
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { Header, PublicHeader, AdminHeader } from "./header";

// Mock 세션 사용자
const mockUser = {
  id: "user-1",
  email: "admin@example.com",
  name: "Admin User",
  role: "ADMIN" as const,
};

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

// Mock UserMenu
vi.mock("@/components/auth/user-menu", () => ({
  UserMenu: ({ user }: { user: typeof mockUser }) => (
    <div data-testid="user-menu">{user.email}</div>
  ),
}));

describe("Header", () => {
  describe("기본 Header", () => {
    it("로고가 렌더링되어야 한다", () => {
      render(<Header />);

      expect(screen.getByText("Docs Portal")).toBeInTheDocument();
    });

    it("로고가 홈으로 링크되어야 한다", () => {
      render(<Header />);

      const logo = screen.getByRole("link", { name: /docs portal/i });
      expect(logo).toHaveAttribute("href", "/");
    });
  });

  describe("PublicHeader", () => {
    it("로그인 버튼이 없어야 한다", () => {
      render(<PublicHeader />);

      expect(screen.queryByText("로그인")).not.toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("로고가 표시되어야 한다", () => {
      render(<PublicHeader />);

      expect(screen.getByText("Docs Portal")).toBeInTheDocument();
    });
  });

  describe("AdminHeader", () => {
    it("사용자 메뉴가 표시되어야 한다", () => {
      render(<AdminHeader user={mockUser} />);

      expect(screen.getByTestId("user-menu")).toBeInTheDocument();
    });

    it("사용자 이메일이 UserMenu에 전달되어야 한다", () => {
      render(<AdminHeader user={mockUser} />);

      expect(screen.getByText("admin@example.com")).toBeInTheDocument();
    });

    it("로고가 표시되어야 한다", () => {
      render(<AdminHeader user={mockUser} />);

      expect(screen.getByText("Docs Portal")).toBeInTheDocument();
    });
  });
});
