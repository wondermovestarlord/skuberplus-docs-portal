/**
 * DocumentViewer 컴포넌트 테스트
 *
 * TASK-050 Acceptance Criteria:
 * - AC1: components/viewer/DocumentViewer.tsx 생성
 * - AC2: HTML 콘텐츠 렌더링
 * - AC3: 코드 블록 구문 강조
 * - AC4: 헤딩에 ID 부여 (TOC 연동)
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { DocumentViewer } from "./document-viewer";

describe("DocumentViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("뷰어가 렌더링되어야 한다", () => {
      render(<DocumentViewer content="<p>테스트</p>" />);

      expect(screen.getByTestId("document-viewer")).toBeInTheDocument();
    });

    it("빈 콘텐츠도 정상 렌더링되어야 한다", () => {
      render(<DocumentViewer content="" />);

      expect(screen.getByTestId("document-viewer")).toBeInTheDocument();
    });
  });

  describe("AC2: HTML 콘텐츠 렌더링", () => {
    it("단락이 렌더링되어야 한다", () => {
      render(<DocumentViewer content="<p>테스트 단락</p>" />);

      expect(screen.getByText("테스트 단락")).toBeInTheDocument();
    });

    it("볼드 텍스트가 렌더링되어야 한다", () => {
      render(<DocumentViewer content="<p><strong>볼드</strong> 텍스트</p>" />);

      expect(screen.getByText("볼드")).toBeInTheDocument();
    });

    it("리스트가 렌더링되어야 한다", () => {
      render(
        <DocumentViewer
          content="<ul><li>항목 1</li><li>항목 2</li></ul>"
        />
      );

      expect(screen.getByText("항목 1")).toBeInTheDocument();
      expect(screen.getByText("항목 2")).toBeInTheDocument();
    });
  });

  describe("AC3: 코드 블록", () => {
    it("코드 블록이 렌더링되어야 한다", () => {
      render(
        <DocumentViewer
          content='<pre><code>const x = 1;</code></pre>'
        />
      );

      expect(screen.getByText("const x = 1;")).toBeInTheDocument();
    });
  });

  describe("AC4: 헤딩 ID", () => {
    it("헤딩에 ID가 부여되어야 한다", () => {
      render(
        <DocumentViewer
          content='<h1 id="시작하기">시작하기</h1><h2 id="설치">설치</h2>'
        />
      );

      const h1 = screen.getByRole("heading", { level: 1 });
      const h2 = screen.getByRole("heading", { level: 2 });

      expect(h1).toHaveAttribute("id", "시작하기");
      expect(h2).toHaveAttribute("id", "설치");
    });
  });

  describe("스타일링", () => {
    it("className prop이 적용되어야 한다", () => {
      render(
        <DocumentViewer
          content="<p>테스트</p>"
          className="custom-class"
        />
      );

      expect(screen.getByTestId("document-viewer")).toHaveClass("custom-class");
    });

    it("prose 스타일이 적용되어야 한다", () => {
      render(<DocumentViewer content="<p>테스트</p>" />);

      expect(screen.getByTestId("document-viewer")).toHaveClass("prose");
    });
  });

  describe("테이블 렌더링", () => {
    it("테이블이 올바르게 렌더링되어야 한다", () => {
      render(
        <DocumentViewer
          content='<table><thead><tr><th>헤더</th></tr></thead><tbody><tr><td>셀</td></tr></tbody></table>'
        />
      );

      expect(screen.getByText("헤더")).toBeInTheDocument();
      expect(screen.getByText("셀")).toBeInTheDocument();
    });
  });

  describe("이미지 렌더링", () => {
    it("이미지가 렌더링되어야 한다", () => {
      render(
        <DocumentViewer
          content='<img src="/test.png" alt="테스트 이미지" />'
        />
      );

      expect(screen.getByAltText("테스트 이미지")).toBeInTheDocument();
    });
  });
});
