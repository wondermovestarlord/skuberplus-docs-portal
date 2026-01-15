/**
 * @vitest-environment jsdom
 */
/**
 * TipTap Mermaid Node Extension 테스트
 *
 * TDD Red Phase: 테스트 먼저 작성
 *
 * @see TASK-047 - Mermaid 확장 (다이어그램 렌더링)
 * @see PRD F-014 - Mermaid 코드 블록 → 다이어그램 렌더링
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";

// Mermaid 모듈 목킹
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({
      svg: '<svg class="mermaid-diagram">mocked diagram</svg>',
    }),
    parse: vi.fn().mockResolvedValue(true),
  },
}));

import { MermaidNodeView, MermaidNodeExtension } from "./tiptap-mermaid-node";

describe("MermaidNodeView 컴포넌트", () => {
  const defaultProps = {
    code: `graph TD
      A[Start] --> B[End]`,
    selected: false,
    onCodeChange: vi.fn(),
    onDelete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("기본 렌더링", () => {
    it("Mermaid 노드가 렌더링된다", async () => {
      render(<MermaidNodeView {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-node")).toBeInTheDocument();
      });
    });

    it("미리보기 모드에서 다이어그램을 표시한다", async () => {
      render(<MermaidNodeView {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-node-preview")).toBeInTheDocument();
      });
    });

    it("빈 코드일 때 placeholder를 표시한다", async () => {
      render(<MermaidNodeView {...defaultProps} code="" />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-node-empty")).toBeInTheDocument();
      });
    });
  });

  describe("편집 모드", () => {
    it("선택 시 편집 모드로 전환된다", async () => {
      render(<MermaidNodeView {...defaultProps} selected={true} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-node-editor")).toBeInTheDocument();
      });
    });

    it("편집 모드에서 코드 에디터와 미리보기를 모두 표시한다", async () => {
      render(<MermaidNodeView {...defaultProps} selected={true} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-code-input")).toBeInTheDocument();
        expect(screen.getByTestId("mermaid-preview-panel")).toBeInTheDocument();
      });
    });

    it("코드 변경 시 onCodeChange 콜백을 호출한다", async () => {
      const onCodeChange = vi.fn();
      render(
        <MermaidNodeView
          {...defaultProps}
          selected={true}
          onCodeChange={onCodeChange}
        />
      );

      await waitFor(() => {
        const input = screen.getByTestId("mermaid-code-input");
        fireEvent.change(input, { target: { value: "graph LR\nA --> B" } });
      });

      expect(onCodeChange).toHaveBeenCalledWith("graph LR\nA --> B");
    });
  });

  describe("삭제 기능", () => {
    it("삭제 버튼 클릭 시 onDelete 콜백을 호출한다", async () => {
      const onDelete = vi.fn();
      render(
        <MermaidNodeView {...defaultProps} selected={true} onDelete={onDelete} />
      );

      await waitFor(() => {
        const deleteButton = screen.getByTestId("mermaid-delete-button");
        fireEvent.click(deleteButton);
      });

      expect(onDelete).toHaveBeenCalled();
    });
  });

  describe("툴바", () => {
    it("선택 시 툴바가 표시된다", async () => {
      render(<MermaidNodeView {...defaultProps} selected={true} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-toolbar")).toBeInTheDocument();
      });
    });

    it("다이어그램 타입 선택 드롭다운이 있다", async () => {
      render(<MermaidNodeView {...defaultProps} selected={true} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-type-select")).toBeInTheDocument();
      });
    });
  });
});

describe("MermaidNodeExtension", () => {
  it("확장이 정의되어 있다", () => {
    expect(MermaidNodeExtension).toBeDefined();
  });

  it("확장 이름이 mermaidBlock이다", () => {
    const ext = MermaidNodeExtension.configure({});
    expect(ext.name).toBe("mermaidBlock");
  });
});
