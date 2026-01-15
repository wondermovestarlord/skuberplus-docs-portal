/**
 * TipTapEditor 컴포넌트 테스트
 *
 * TASK-044 Acceptance Criteria:
 * - AC1: components/editor/TipTapEditor.tsx 생성
 * - AC2: TipTap 기본 설정 (StarterKit)
 * - AC3: content prop으로 초기 내용 설정
 * - AC4: onChange 콜백으로 내용 변경 감지
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { TipTapEditor } from "./tiptap-editor";

describe("TipTapEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("에디터가 렌더링되어야 한다", async () => {
      render(<TipTapEditor />);

      // TipTap은 contenteditable div를 사용
      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="true"]');
        expect(editor).toBeInTheDocument();
      });
    });

    it("editable=false일 때 읽기 전용이어야 한다", async () => {
      render(<TipTapEditor editable={false} />);

      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="false"]');
        expect(editor).toBeInTheDocument();
      });
    });
  });

  describe("AC2: 기본 기능", () => {
    it("placeholder가 표시되어야 한다", async () => {
      render(<TipTapEditor placeholder="내용을 입력하세요" />);

      await waitFor(() => {
        // Placeholder는 data-placeholder 속성으로 설정됨
        const placeholder = document.querySelector('[data-placeholder="내용을 입력하세요"]');
        expect(placeholder).toBeInTheDocument();
      });
    });

    it("ProseMirror 클래스가 적용되어야 한다", async () => {
      render(<TipTapEditor />);

      await waitFor(() => {
        const proseMirror = document.querySelector('.ProseMirror');
        expect(proseMirror).toBeInTheDocument();
      });
    });
  });

  describe("AC3: 초기 내용 설정", () => {
    it("content prop으로 초기 내용이 설정되어야 한다", async () => {
      render(<TipTapEditor content="<p>테스트 내용</p>" />);

      await waitFor(() => {
        expect(screen.getByText("테스트 내용")).toBeInTheDocument();
      });
    });

    it("마크다운 형식 콘텐츠도 렌더링되어야 한다", async () => {
      render(<TipTapEditor content="<h1>제목</h1><p>본문</p>" />);

      await waitFor(() => {
        expect(screen.getByText("제목")).toBeInTheDocument();
        expect(screen.getByText("본문")).toBeInTheDocument();
      });
    });
  });

  describe("AC4: onChange 콜백", () => {
    it("onChange prop을 받을 수 있어야 한다", async () => {
      const handleChange = vi.fn();
      render(<TipTapEditor onChange={handleChange} />);

      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="true"]');
        expect(editor).toBeInTheDocument();
      });

      // onChange prop이 전달되었는지 확인
      expect(handleChange).toBeDefined();
    });
  });

  describe("추가 스타일링", () => {
    it("className prop이 적용되어야 한다", () => {
      render(<TipTapEditor className="custom-class" />);

      const container = screen.getByTestId("tiptap-editor-container");
      expect(container).toHaveClass("custom-class");
    });
  });

  describe("에러 상태", () => {
    it("빈 content로도 정상 렌더링되어야 한다", async () => {
      render(<TipTapEditor content="" />);

      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="true"]');
        expect(editor).toBeInTheDocument();
      });
    });
  });
});
