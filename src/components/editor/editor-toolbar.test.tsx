/**
 * EditorToolbar 컴포넌트 테스트
 *
 * TASK-045 Acceptance Criteria:
 * - AC1: components/editor/EditorToolbar.tsx 생성
 * - AC2: Bold, Italic, Strikethrough 버튼
 * - AC3: H1, H2, H3 헤딩 버튼
 * - AC4: 리스트 버튼 (ul, ol)
 * - AC5: 코드 블록, 인용문 버튼
 * - AC6: 현재 상태에 따른 활성화 표시
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EditorToolbar } from "./editor-toolbar";

/**
 * Mock Editor 타입
 */
const createMockEditor = (activeStates: Record<string, boolean> = {}) => ({
  isActive: vi.fn((type: string, attrs?: Record<string, unknown>) => {
    if (attrs && attrs.level) {
      return activeStates[`heading-${attrs.level}`] || false;
    }
    return activeStates[type] || false;
  }),
  chain: vi.fn(() => ({
    focus: vi.fn(() => ({
      toggleBold: vi.fn(() => ({ run: vi.fn() })),
      toggleItalic: vi.fn(() => ({ run: vi.fn() })),
      toggleStrike: vi.fn(() => ({ run: vi.fn() })),
      toggleHeading: vi.fn(() => ({ run: vi.fn() })),
      toggleBulletList: vi.fn(() => ({ run: vi.fn() })),
      toggleOrderedList: vi.fn(() => ({ run: vi.fn() })),
      toggleCodeBlock: vi.fn(() => ({ run: vi.fn() })),
      toggleBlockquote: vi.fn(() => ({ run: vi.fn() })),
    })),
  })),
  can: vi.fn(() => ({
    chain: vi.fn(() => ({
      focus: vi.fn(() => ({
        toggleBold: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleItalic: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleStrike: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleHeading: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleBulletList: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleOrderedList: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleCodeBlock: vi.fn(() => ({ run: vi.fn(() => true) })),
        toggleBlockquote: vi.fn(() => ({ run: vi.fn(() => true) })),
      })),
    })),
  })),
});

describe("EditorToolbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("툴바가 렌더링되어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByRole("toolbar")).toBeInTheDocument();
    });

    it("editor가 null일 때 렌더링하지 않아야 한다", () => {
      render(<EditorToolbar editor={null} />);

      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    });
  });

  describe("AC2: 텍스트 서식 버튼", () => {
    it("Bold 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("굵게 (Ctrl+B)")).toBeInTheDocument();
    });

    it("Italic 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("기울임 (Ctrl+I)")).toBeInTheDocument();
    });

    it("Strikethrough 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("취소선")).toBeInTheDocument();
    });
  });

  describe("AC3: 헤딩 버튼", () => {
    it("H1, H2, H3 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("제목 1")).toBeInTheDocument();
      expect(screen.getByTitle("제목 2")).toBeInTheDocument();
      expect(screen.getByTitle("제목 3")).toBeInTheDocument();
    });
  });

  describe("AC4: 리스트 버튼", () => {
    it("Bullet 리스트 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("글머리 기호 목록")).toBeInTheDocument();
    });

    it("Ordered 리스트 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("번호 매기기 목록")).toBeInTheDocument();
    });
  });

  describe("AC5: 코드/인용문 버튼", () => {
    it("코드 블록 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("코드 블록")).toBeInTheDocument();
    });

    it("인용문 버튼이 있어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      expect(screen.getByTitle("인용문")).toBeInTheDocument();
    });
  });

  describe("AC6: 활성화 상태 표시", () => {
    it("Bold 활성화 시 버튼이 활성화 상태여야 한다", () => {
      const editor = createMockEditor({ bold: true });
      render(<EditorToolbar editor={editor as never} />);

      const boldButton = screen.getByTitle("굵게 (Ctrl+B)");
      expect(boldButton).toHaveAttribute("data-active", "true");
    });

    it("H2 활성화 시 버튼이 활성화 상태여야 한다", () => {
      const editor = createMockEditor({ "heading-2": true });
      render(<EditorToolbar editor={editor as never} />);

      const h2Button = screen.getByTitle("제목 2");
      expect(h2Button).toHaveAttribute("data-active", "true");
    });
  });

  describe("버튼 클릭 동작", () => {
    it("Bold 버튼 클릭 시 toggleBold가 호출되어야 한다", () => {
      const editor = createMockEditor();
      render(<EditorToolbar editor={editor as never} />);

      const boldButton = screen.getByTitle("굵게 (Ctrl+B)");
      fireEvent.click(boldButton);

      expect(editor.chain).toHaveBeenCalled();
    });
  });
});
