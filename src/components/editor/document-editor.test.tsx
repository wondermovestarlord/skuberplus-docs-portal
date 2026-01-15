/**
 * DocumentEditor 통합 컴포넌트 테스트
 *
 * TASK-048 Acceptance Criteria:
 * - AC1: TipTapEditor + EditorToolbar 통합
 * - AC2: 모든 확장 기능 포함 (이미지, 링크, 테이블)
 * - AC3: 저장 기능 연동
 * - AC4: 자동 저장 기능
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { DocumentEditor } from "./document-editor";

// fetch mock
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("DocumentEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ document: {} }),
    });
  });

  describe("AC1: 통합 렌더링", () => {
    it("에디터와 툴바가 함께 렌더링되어야 한다", async () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent="<p>초기 내용</p>"
          onSave={() => {}}
        />
      );

      // 에디터 렌더링 확인
      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="true"]');
        expect(editor).toBeInTheDocument();
      });

      // 툴바 렌더링 확인
      expect(screen.getByRole("toolbar")).toBeInTheDocument();
    });

    it("초기 콘텐츠가 표시되어야 한다", async () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent="<p>테스트 콘텐츠</p>"
          onSave={() => {}}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("테스트 콘텐츠")).toBeInTheDocument();
      });
    });
  });

  describe("AC2: 확장 기능", () => {
    it("Bold 버튼이 있어야 한다", async () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent=""
          onSave={() => {}}
        />
      );

      await waitFor(() => {
        expect(screen.getByTitle("굵게 (Ctrl+B)")).toBeInTheDocument();
      });
    });

    it("H1, H2, H3 버튼이 있어야 한다", async () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent=""
          onSave={() => {}}
        />
      );

      await waitFor(() => {
        expect(screen.getByTitle("제목 1")).toBeInTheDocument();
        expect(screen.getByTitle("제목 2")).toBeInTheDocument();
        expect(screen.getByTitle("제목 3")).toBeInTheDocument();
      });
    });
  });

  describe("AC3: 저장 기능", () => {
    it("저장 버튼 클릭 시 onSave가 호출되어야 한다", async () => {
      const handleSave = vi.fn();
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent="<p>내용</p>"
          onSave={handleSave}
        />
      );

      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="true"]');
        expect(editor).toBeInTheDocument();
      });

      const saveButton = screen.getByText("저장");
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(handleSave).toHaveBeenCalled();
      });
    });
  });

  describe("읽기 전용 모드", () => {
    it("readOnly=true일 때 툴바가 숨겨져야 한다", async () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent="<p>내용</p>"
          onSave={() => {}}
          readOnly
        />
      );

      await waitFor(() => {
        const editor = document.querySelector('[contenteditable="false"]');
        expect(editor).toBeInTheDocument();
      });

      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    });
  });

  describe("로딩 상태", () => {
    it("isLoading=true일 때 로딩 스피너가 표시되어야 한다", () => {
      render(
        <DocumentEditor
          documentId="doc-1"
          initialContent=""
          onSave={() => {}}
          isLoading
        />
      );

      expect(screen.getByTestId("editor-loading")).toBeInTheDocument();
    });
  });
});
