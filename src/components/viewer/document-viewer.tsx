"use client";

/**
 * DocumentViewer - 문서 뷰어 컴포넌트
 *
 * HTML 콘텐츠를 읽기 전용으로 렌더링
 * - Tailwind Typography (prose) 스타일
 * - 코드 블록 구문 강조
 * - Mermaid 다이어그램 자동 렌더링
 * - 헤딩 ID (TOC 연동)
 *
 * @see TASK-050 - DocumentViewer 읽기 전용 컴포넌트
 * @see TASK-047 - Mermaid 확장 (다이어그램 렌더링)
 */
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { MermaidBlock } from "@/components/editor/mermaid-extension";

/**
 * DocumentViewer Props
 */
export interface DocumentViewerProps {
  /** HTML 콘텐츠 */
  content: string;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * Mermaid 코드 블록 파싱
 *
 * HTML에서 Mermaid 코드 블록을 추출
 *
 * @param html - HTML 문자열
 * @returns Mermaid 코드와 위치 정보 배열
 */
function parseMermaidBlocks(html: string): Array<{ code: string; placeholder: string }> {
  const mermaidBlocks: Array<{ code: string; placeholder: string }> = [];

  // data-type="mermaid" div 또는 pre.language-mermaid 찾기
  const mermaidRegex = /<div[^>]*data-type="mermaid"[^>]*>[\s\S]*?<pre[^>]*class="language-mermaid"[^>]*>([\s\S]*?)<\/pre>[\s\S]*?<\/div>|<pre[^>]*class="language-mermaid"[^>]*>([\s\S]*?)<\/pre>/gi;

  let match;
  let index = 0;

  while ((match = mermaidRegex.exec(html)) !== null) {
    const code = (match[1] || match[2] || "").trim();
    const placeholder = `__MERMAID_BLOCK_${index}__`;
    mermaidBlocks.push({ code, placeholder });
    index++;
  }

  return mermaidBlocks;
}

/**
 * MermaidRenderer 서브 컴포넌트
 *
 * 파싱된 Mermaid 블록을 렌더링
 */
function MermaidRenderer({ code }: { code: string }) {
  return (
    <div className="my-4 not-prose">
      <MermaidBlock code={code} />
    </div>
  );
}

/**
 * DocumentViewer 컴포넌트
 *
 * @param props - DocumentViewerProps
 * @returns 문서 뷰어 컴포넌트
 */
export function DocumentViewer({ content, className }: DocumentViewerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [mermaidBlocks, setMermaidBlocks] = React.useState<Array<{ code: string; placeholder: string }>>([]);

  // Mermaid 블록 파싱
  React.useEffect(() => {
    const blocks = parseMermaidBlocks(content);
    setMermaidBlocks(blocks);
  }, [content]);

  // Mermaid 블록을 placeholder로 대체한 HTML
  const processedContent = React.useMemo(() => {
    let html = content;

    // Mermaid 블록을 placeholder로 대체
    const mermaidRegex = /<div[^>]*data-type="mermaid"[^>]*>[\s\S]*?<pre[^>]*class="language-mermaid"[^>]*>[\s\S]*?<\/pre>[\s\S]*?<\/div>|<pre[^>]*class="language-mermaid"[^>]*>[\s\S]*?<\/pre>/gi;

    let index = 0;
    html = html.replace(mermaidRegex, () => {
      const placeholder = `<div data-mermaid-placeholder="${index}"></div>`;
      index++;
      return placeholder;
    });

    return html;
  }, [content]);

  // DOM에서 Mermaid placeholder를 찾아 렌더링
  React.useEffect(() => {
    if (!containerRef.current || mermaidBlocks.length === 0) return;

    // placeholder 요소 찾기
    const placeholders = containerRef.current.querySelectorAll("[data-mermaid-placeholder]");

    placeholders.forEach((placeholder) => {
      const index = parseInt(placeholder.getAttribute("data-mermaid-placeholder") || "0", 10);
      const block = mermaidBlocks[index];

      if (block && !placeholder.hasChildNodes()) {
        // React 포털 대신 직접 렌더링 마커 추가
        placeholder.setAttribute("data-mermaid-code", block.code);
      }
    });
  }, [processedContent, mermaidBlocks]);

  return (
    <div ref={containerRef}>
      <article
        data-testid="document-viewer"
        className={cn(
          "prose prose-slate dark:prose-invert max-w-none",
          // 헤딩 스타일
          "prose-headings:scroll-mt-20",
          "prose-h1:text-3xl prose-h1:font-bold prose-h1:border-b prose-h1:pb-2 prose-h1:mb-4",
          "prose-h2:text-2xl prose-h2:font-semibold prose-h2:mt-8 prose-h2:mb-4",
          "prose-h3:text-xl prose-h3:font-semibold prose-h3:mt-6 prose-h3:mb-3",
          // 코드 블록 스타일
          "prose-pre:bg-muted prose-pre:rounded-lg prose-pre:p-4",
          "prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded",
          "prose-code:before:content-none prose-code:after:content-none",
          // 링크 스타일
          "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
          // 테이블 스타일
          "prose-table:border-collapse prose-table:w-full",
          "prose-th:border prose-th:border-border prose-th:p-2 prose-th:bg-muted",
          "prose-td:border prose-td:border-border prose-td:p-2",
          // 이미지 스타일
          "prose-img:rounded-lg prose-img:max-w-full prose-img:h-auto",
          // 리스트 스타일
          "prose-ul:list-disc prose-ol:list-decimal",
          "prose-li:my-1",
          // 인용문 스타일
          "prose-blockquote:border-l-4 prose-blockquote:border-primary",
          "prose-blockquote:pl-4 prose-blockquote:italic",
          className
        )}
        dangerouslySetInnerHTML={{ __html: processedContent }}
      />

      {/* Mermaid 블록 렌더링 (Portal 대용) */}
      {mermaidBlocks.map((block, index) => (
        <MermaidPortal key={index} code={block.code} index={index} containerRef={containerRef} />
      ))}
    </div>
  );
}

/**
 * MermaidPortal 컴포넌트
 *
 * Mermaid 블록을 해당 placeholder 위치에 렌더링
 */
function MermaidPortal({
  code,
  index,
  containerRef,
}: {
  code: string;
  index: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [target, setTarget] = React.useState<HTMLElement | null>(null);
  const [isReady, setIsReady] = React.useState(false);

  // placeholder 요소 찾기
  React.useEffect(() => {
    if (!containerRef.current) return;

    const placeholder = containerRef.current.querySelector(
      `[data-mermaid-placeholder="${index}"]`
    ) as HTMLElement | null;

    if (placeholder) {
      setTarget(placeholder);
    }
  }, [containerRef, index]);

  // target이 준비되면 초기화
  React.useEffect(() => {
    if (!target) return;

    // placeholder 초기화
    target.innerHTML = "";
    target.className = "my-4";
    setIsReady(true);
  }, [target]);

  // 모든 hooks 호출 후에 조건부 렌더링
  if (!target || !isReady) return null;

  return createPortal(<MermaidRenderer code={code} />, target);
}

export default DocumentViewer;
