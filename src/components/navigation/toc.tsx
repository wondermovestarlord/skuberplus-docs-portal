"use client";

/**
 * TOC - Table of Contents 컴포넌트
 *
 * 문서 내 헤딩 기반 목차 (우측 사이드바)
 * - H1~H3 헤딩 추출
 * - 클릭 시 해당 섹션으로 스크롤
 * - 현재 보고 있는 섹션 하이라이트
 *
 * @see TASK-042 - TOC 컴포넌트
 */
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * 헤딩 정보 타입
 */
export interface Heading {
  id: string;
  text: string;
  level: number;
}

/**
 * TOC Props
 */
export interface TOCProps {
  /** 마크다운 콘텐츠 */
  content: string;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * 마크다운 콘텐츠에서 H1~H3 헤딩 추출
 *
 * @param content - 마크다운 콘텐츠
 * @returns 헤딩 배열
 */
export function extractHeadings(content: string): Heading[] {
  if (!content) return [];

  const headings: Heading[] = [];
  // H1~H3 매칭 (줄 시작에서 #, ##, ### 뒤에 공백과 텍스트)
  const headingRegex = /^(#{1,3})\s+(.+)$/gm;

  let match;
  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length;
    const text = match[2].trim();
    // slug 생성 (한글 지원, 공백은 하이픈으로)
    const id = text.replace(/\s+/g, "-");

    headings.push({ id, text, level });
  }

  return headings;
}

/**
 * 레벨에 따른 패딩 클래스 반환
 */
function getLevelPadding(level: number): string {
  switch (level) {
    case 1:
      return "pl-0";
    case 2:
      return "pl-3";
    case 3:
      return "pl-6";
    default:
      return "pl-0";
  }
}

/**
 * TOC 컴포넌트
 *
 * @param props - TOCProps
 * @returns 목차 컴포넌트
 */
export function TOC({ content, className }: TOCProps) {
  const headings = React.useMemo(() => extractHeadings(content), [content]);
  const [activeId, setActiveId] = React.useState<string>("");

  /**
   * Intersection Observer로 현재 섹션 감지
   */
  React.useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-20% 0px -80% 0px",
        threshold: 0,
      }
    );

    // 헤딩 요소 관찰
    headings.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [headings]);

  /**
   * 헤딩 클릭 핸들러
   */
  const handleClick = React.useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault();
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        setActiveId(id);
      }
    },
    []
  );

  // 헤딩이 없으면 렌더링하지 않음
  if (headings.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="목차"
      className={cn("text-sm", className)}
    >
      <h2 className="font-semibold mb-3 text-foreground">목차</h2>
      <ul className="space-y-2">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              onClick={(e) => handleClick(e, heading.id)}
              className={cn(
                "block py-1 text-muted-foreground transition-colors",
                "hover:text-foreground",
                getLevelPadding(heading.level),
                activeId === heading.id && "text-primary font-medium"
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default TOC;
