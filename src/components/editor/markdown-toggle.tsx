"use client";

/**
 * Markdown Mode Toggle - WYSIWYG ↔ Markdown 전환 컴포넌트
 *
 * HTML과 Markdown 간의 양방향 변환을 지원
 * - Turndown: HTML → Markdown
 * - Marked: Markdown → HTML
 *
 * @see TASK-045 - WYSIWYG ↔ Markdown 모드 전환
 * @see PRD F-012 - Markdown 모드 전환 기능
 */
import * as React from "react";
import TurndownService from "turndown";
import { marked } from "marked";
import { cn } from "@/lib/utils";

/**
 * 에디터 모드 타입
 */
export type EditorMode = "wysiwyg" | "markdown";

/**
 * Turndown 서비스 인스턴스 (싱글톤)
 */
let turndownService: TurndownService | null = null;

/**
 * Turndown 서비스 초기화
 *
 * @returns TurndownService 인스턴스
 */
function getTurndownService(): TurndownService {
  if (!turndownService) {
    turndownService = new TurndownService({
      headingStyle: "atx", // # 스타일 헤딩
      codeBlockStyle: "fenced", // ``` 스타일 코드 블록
      bulletListMarker: "-", // - 스타일 리스트
      emDelimiter: "*", // *italic*
      strongDelimiter: "**", // **bold**
    });

    // 코드 블록 규칙 추가
    turndownService.addRule("fencedCodeBlock", {
      filter: (node) => {
        return Boolean(
          node.nodeName === "PRE" &&
          node.firstChild &&
          (node.firstChild as Element).nodeName === "CODE"
        );
      },
      replacement: (content, node) => {
        const codeNode = (node as Element).querySelector("code");
        const language =
          codeNode?.className.replace(/^language-/, "").split(" ")[0] || "";
        const code = codeNode?.textContent || content;
        return `\n\`\`\`${language}\n${code}\n\`\`\`\n`;
      },
    });
  }
  return turndownService;
}

/**
 * HTML을 Markdown으로 변환
 *
 * @param html - HTML 문자열
 * @returns Markdown 문자열
 */
export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return "";

  const service = getTurndownService();
  return service.turndown(html);
}

/**
 * Markdown을 HTML로 변환
 *
 * @param markdown - Markdown 문자열
 * @returns HTML 문자열 Promise
 */
export async function markdownToHtml(markdown: string): Promise<string> {
  if (!markdown.trim()) return "";

  // marked 설정
  marked.setOptions({
    gfm: true, // GitHub Flavored Markdown
    breaks: true, // 줄바꿈 처리
  });

  const html = await marked.parse(markdown);
  return html;
}

/**
 * useMarkdownMode 훅
 *
 * WYSIWYG/Markdown 모드 상태 관리 훅
 *
 * @param initialHtml - 초기 HTML 콘텐츠
 * @returns 모드 상태와 제어 함수
 */
export function useMarkdownMode(initialHtml: string) {
  const [mode, setMode] = React.useState<EditorMode>("wysiwyg");
  const [html, setHtml] = React.useState(initialHtml);
  const [markdown, setMarkdown] = React.useState("");

  // HTML → Markdown 변환
  React.useEffect(() => {
    if (mode === "markdown") {
      const md = htmlToMarkdown(html);
      setMarkdown(md);
    }
  }, [mode, html]);

  /**
   * 모드 토글
   */
  const toggleMode = React.useCallback(async () => {
    if (mode === "wysiwyg") {
      // WYSIWYG → Markdown
      const md = htmlToMarkdown(html);
      setMarkdown(md);
      setMode("markdown");
    } else {
      // Markdown → WYSIWYG
      const newHtml = await markdownToHtml(markdown);
      setHtml(newHtml);
      setMode("wysiwyg");
    }
  }, [mode, html, markdown]);

  /**
   * HTML 업데이트
   */
  const updateHtml = React.useCallback((newHtml: string) => {
    setHtml(newHtml);
  }, []);

  /**
   * Markdown 업데이트
   */
  const updateMarkdown = React.useCallback((newMarkdown: string) => {
    setMarkdown(newMarkdown);
  }, []);

  return {
    mode,
    html,
    markdown,
    toggleMode,
    updateHtml,
    updateMarkdown,
  };
}

/**
 * MarkdownToggle Props
 */
export interface MarkdownToggleProps {
  /** HTML 콘텐츠 */
  content: string;
  /** 콘텐츠 변경 콜백 */
  onChange: (content: string) => void;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * MarkdownToggle 컴포넌트
 *
 * WYSIWYG/Markdown 모드 전환 UI
 *
 * @param props - MarkdownToggleProps
 * @returns 모드 전환 컴포넌트
 */
export function MarkdownToggle({
  content,
  onChange,
  className,
}: MarkdownToggleProps) {
  const { mode, markdown, toggleMode, updateMarkdown } = useMarkdownMode(content);

  /**
   * Markdown 변경 핸들러
   */
  const handleMarkdownChange = React.useCallback(
    async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newMarkdown = e.target.value;
      updateMarkdown(newMarkdown);

      // HTML로 변환하여 콜백 호출
      const html = await markdownToHtml(newMarkdown);
      onChange(html);
    },
    [updateMarkdown, onChange]
  );

  return (
    <div className={cn("flex flex-col", className)}>
      {/* 모드 전환 헤더 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
        <span data-testid="current-mode" className="text-xs text-muted-foreground">
          현재 모드: {mode === "wysiwyg" ? "Rich Text" : "Markdown"}
        </span>
        <button
          data-testid="mode-toggle-button"
          onClick={toggleMode}
          className={cn(
            "px-3 py-1 text-xs font-medium rounded",
            "bg-background border border-border",
            "hover:bg-muted transition-colors"
          )}
        >
          {mode === "wysiwyg" ? "Markdown으로 전환" : "WYSIWYG로 전환"}
        </button>
      </div>

      {/* Markdown 에디터 (Markdown 모드일 때만) */}
      {mode === "markdown" && (
        <textarea
          data-testid="markdown-editor"
          value={markdown}
          onChange={handleMarkdownChange}
          className={cn(
            "flex-1 min-h-[300px] p-4",
            "bg-background font-mono text-sm",
            "border-none focus:outline-none resize-none"
          )}
          placeholder="Markdown을 입력하세요..."
        />
      )}
    </div>
  );
}

export default MarkdownToggle;
