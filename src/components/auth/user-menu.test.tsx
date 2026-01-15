/**
 * UserMenu 컴포넌트 테스트
 *
 * TDD RED → GREEN → REFACTOR
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UserMenu } from "./user-menu";

// Mock next-auth/react
vi.mock("next-auth/react", () => ({
  signOut: vi.fn(),
}));

// Mock session data
const mockSession = {
  user: {
    id: "user-1",
    email: "admin@example.com",
    name: "Admin User",
    role: "ADMIN" as const,
  },
};

describe("UserMenu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("렌더링", () => {
    it("사용자 이름이 표시되어야 한다", () => {
      render(<UserMenu user={mockSession.user} />);

      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    it("사용자 이메일이 표시되어야 한다", () => {
      render(<UserMenu user={mockSession.user} />);

      expect(screen.getByText("admin@example.com")).toBeInTheDocument();
    });

    it("이름이 없으면 이메일만 표시되어야 한다", () => {
      const userWithoutName = { ...mockSession.user, name: null };
      render(<UserMenu user={userWithoutName} />);

      expect(screen.queryByText("Admin User")).not.toBeInTheDocument();
      expect(screen.getByText("admin@example.com")).toBeInTheDocument();
    });
  });

  describe("드롭다운 트리거", () => {
    it("버튼이 렌더링되어야 한다", () => {
      render(<UserMenu user={mockSession.user} />);

      const trigger = screen.getByRole("button");
      expect(trigger).toBeInTheDocument();
    });

    it("트리거 버튼의 초기 상태가 닫힘이어야 한다", () => {
      render(<UserMenu user={mockSession.user} />);

      const trigger = screen.getByRole("button");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("트리거가 aria-haspopup=menu 속성을 가져야 한다", () => {
      render(<UserMenu user={mockSession.user} />);

      const trigger = screen.getByRole("button");
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    });
  });

  describe("아바타", () => {
    it("사용자 이니셜이 아바타에 표시되어야 한다 (두 단어)", () => {
      render(<UserMenu user={mockSession.user} />);

      // "Admin User"의 이니셜 "AU"
      expect(screen.getByText("AU")).toBeInTheDocument();
    });

    it("단일 단어 이름의 이니셜은 첫 글자만", () => {
      const userSingleName = { ...mockSession.user, name: "Admin" };
      render(<UserMenu user={userSingleName} />);

      expect(screen.getByText("A")).toBeInTheDocument();
    });

    it("이름이 없으면 이메일 첫 글자가 표시되어야 한다", () => {
      const userWithoutName = { ...mockSession.user, name: null };
      render(<UserMenu user={userWithoutName} />);

      // "admin@example.com"의 첫 글자 "A"
      expect(screen.getByText("A")).toBeInTheDocument();
    });
  });

  describe("역할별 표시", () => {
    it("EDITOR 역할 사용자도 정상 렌더링", () => {
      const editorUser = { ...mockSession.user, role: "EDITOR" as const };
      render(<UserMenu user={editorUser} />);

      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    it("VIEWER 역할 사용자도 정상 렌더링", () => {
      const viewerUser = { ...mockSession.user, role: "VIEWER" as const };
      render(<UserMenu user={viewerUser} />);

      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });
  });
});
