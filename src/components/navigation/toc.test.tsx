/**
 * TOC (Table of Contents) 컴포넌트 테스트
 *
 * TASK-042 Acceptance Criteria:
 * - AC1: components/navigation/TOC.tsx 생성
 * - AC2: 문서 content에서 H1~H3 헤딩 추출
 * - AC3: 클릭 시 해당 섹션으로 스크롤
 * - AC4: 현재 보고 있는 섹션 하이라이트 (Intersection Observer)
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TOC, extractHeadings } from "./toc";

// IntersectionObserver mock
class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  constructor(callback: IntersectionObserverCallback) {
    // 콜백 저장 (필요 시 사용)
  }
}
window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

// scrollIntoView mock
Element.prototype.scrollIntoView = vi.fn();

/**
 * 테스트용 마크다운 콘텐츠
 */
const mockContent = `
# 시작하기

소개 문장입니다.

## 설치 방법

설치 관련 내용입니다.

### npm 사용

npm으로 설치하는 방법입니다.

### yarn 사용

yarn으로 설치하는 방법입니다.

## 설정

설정 관련 내용입니다.

### 기본 설정

기본 설정 방법입니다.
`;

describe("TOC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("extractHeadings 유틸리티", () => {
    it("마크다운에서 H1~H3 헤딩을 추출해야 한다", () => {
      const headings = extractHeadings(mockContent);

      expect(headings).toHaveLength(6);
      expect(headings[0]).toEqual({
        id: "시작하기",
        text: "시작하기",
        level: 1,
      });
      expect(headings[1]).toEqual({
        id: "설치-방법",
        text: "설치 방법",
        level: 2,
      });
      expect(headings[2]).toEqual({
        id: "npm-사용",
        text: "npm 사용",
        level: 3,
      });
    });

    it("H4 이하 헤딩은 무시해야 한다", () => {
      const content = `
# 제목

## 소제목

#### 너무 깊은 제목
`;
      const headings = extractHeadings(content);

      expect(headings).toHaveLength(2);
      expect(headings.find((h) => h.text === "너무 깊은 제목")).toBeUndefined();
    });

    it("빈 콘텐츠에서는 빈 배열을 반환해야 한다", () => {
      const headings = extractHeadings("");
      expect(headings).toEqual([]);
    });
  });

  describe("AC1: 컴포넌트 렌더링", () => {
    it("TOC 컴포넌트가 렌더링되어야 한다", () => {
      render(<TOC content={mockContent} />);

      expect(screen.getByRole("navigation")).toBeInTheDocument();
    });

    it("목차 제목이 표시되어야 한다", () => {
      render(<TOC content={mockContent} />);

      expect(screen.getByText("목차")).toBeInTheDocument();
    });
  });

  describe("AC2: 헤딩 목록 표시", () => {
    it("추출된 헤딩들이 목록으로 표시되어야 한다", () => {
      render(<TOC content={mockContent} />);

      expect(screen.getByText("시작하기")).toBeInTheDocument();
      expect(screen.getByText("설치 방법")).toBeInTheDocument();
      expect(screen.getByText("npm 사용")).toBeInTheDocument();
      expect(screen.getByText("yarn 사용")).toBeInTheDocument();
      expect(screen.getByText("설정")).toBeInTheDocument();
      expect(screen.getByText("기본 설정")).toBeInTheDocument();
    });

    it("헤딩 레벨에 따라 들여쓰기가 적용되어야 한다", () => {
      render(<TOC content={mockContent} />);

      const h2Item = screen.getByText("설치 방법").closest("a");
      const h3Item = screen.getByText("npm 사용").closest("a");

      // H2는 기본 패딩, H3는 추가 패딩
      expect(h2Item?.className).toContain("pl-");
      expect(h3Item?.className).toContain("pl-");
    });
  });

  describe("AC3: 클릭 시 스크롤", () => {
    it("헤딩 클릭 시 해당 섹션으로 스크롤해야 한다", () => {
      // DOM에 해당 ID를 가진 요소 생성
      const targetElement = document.createElement("h2");
      targetElement.id = "설치-방법";
      document.body.appendChild(targetElement);

      render(<TOC content={mockContent} />);

      const link = screen.getByText("설치 방법");
      fireEvent.click(link);

      expect(targetElement.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });

      // 정리
      document.body.removeChild(targetElement);
    });
  });

  describe("빈 상태 처리", () => {
    it("헤딩이 없으면 목차가 표시되지 않아야 한다", () => {
      render(<TOC content="헤딩 없는 일반 텍스트입니다." />);

      expect(screen.queryByText("목차")).not.toBeInTheDocument();
    });
  });
});
