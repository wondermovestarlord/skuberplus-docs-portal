"use client";

/**
 * Mermaid Extension - 다이어그램 렌더링 컴포넌트
 *
 * Mermaid.js를 사용하여 다이어그램을 렌더링
 * - Flowchart, Sequence, Class, State, ER, Gantt 지원
 * - 편집 모드: 코드 + 미리보기 분할
 * - 뷰 모드: 다이어그램만 표시
 * - 다크 테마 지원
 *
 * @see TASK-047 - Mermaid 확장 (다이어그램 렌더링)
 * @see PRD F-014 - Mermaid 코드 블록 → 다이어그램 렌더링
 */
import * as React from "react";
import { cn } from "@/lib/utils";

// Mermaid는 클라이언트에서만 동작하므로 dynamic import 사용
let mermaidModule: typeof import("mermaid").default | null = null;

/**
 * Mermaid 초기화 훅
 *
 * @returns mermaid 초기화 상태 및 렌더링 함수
 */
export function useMermaid() {
  const [isInitialized, setIsInitialized] = React.useState(false);
  const idCounterRef = React.useRef(0);

  /**
   * Mermaid 초기화
   */
  React.useEffect(() => {
    async function initMermaid() {
      if (typeof window === "undefined") return;

      try {
        const mermaid = (await import("mermaid")).default;
        mermaidModule = mermaid;

        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "loose",
          fontFamily: "inherit",
        });

        setIsInitialized(true);
      } catch (error) {
        console.error("Mermaid 초기화 실패:", error);
      }
    }

    initMermaid();
  }, []);

  /**
   * 다이어그램 렌더링 함수
   *
   * @param id - 고유 ID
   * @param code - Mermaid 코드
   * @returns SVG 문자열 또는 null
   */
  const renderDiagram = React.useCallback(
    async (id: string, code: string): Promise<string | null> => {
      if (!mermaidModule || !code.trim()) return null;

      try {
        // 코드 유효성 검사
        await mermaidModule.parse(code);

        // 고유 ID 생성
        const uniqueId = `mermaid-${id}-${idCounterRef.current++}`;
        const { svg } = await mermaidModule.render(uniqueId, code);
        return svg;
      } catch (error) {
        console.error("Mermaid 렌더링 실패:", error);
        throw error;
      }
    },
    []
  );

  return { isInitialized, renderDiagram };
}

/**
 * MermaidBlock Props
 */
export interface MermaidBlockProps {
  /** Mermaid 코드 */
  code: string;
  /** 테마 (dark/light) */
  theme?: "dark" | "light";
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * MermaidBlock 컴포넌트
 *
 * Mermaid 코드를 다이어그램으로 렌더링
 *
 * @param props - MermaidBlockProps
 * @returns Mermaid 다이어그램 블록
 */
export function MermaidBlock({
  code,
  theme = "dark",
  className,
}: MermaidBlockProps) {
  const [svg, setSvg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const { isInitialized, renderDiagram } = useMermaid();

  /**
   * 다이어그램 렌더링
   */
  React.useEffect(() => {
    async function render() {
      if (!isInitialized) return;

      // 빈 코드 처리
      if (!code.trim()) {
        setIsLoading(false);
        setSvg(null);
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const result = await renderDiagram("block", code);
        setSvg(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "렌더링 실패");
        setSvg(null);
      } finally {
        setIsLoading(false);
      }
    }

    render();
  }, [code, isInitialized, renderDiagram]);

  // 빈 코드일 때 placeholder
  if (!code.trim()) {
    return (
      <div
        data-testid="mermaid-placeholder"
        className={cn(
          "flex items-center justify-center p-8",
          "border border-dashed border-muted-foreground/30 rounded-lg",
          "text-muted-foreground text-sm",
          className
        )}
      >
        Mermaid 코드를 입력하세요
      </div>
    );
  }

  // 로딩 상태
  if (isLoading || !isInitialized) {
    return (
      <div
        data-testid="mermaid-loading"
        className={cn(
          "flex items-center justify-center p-8",
          "bg-muted/30 rounded-lg",
          className
        )}
      >
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
      </div>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <div
        data-testid="mermaid-error"
        className={cn(
          "p-4 rounded-lg",
          "bg-destructive/10 border border-destructive/30",
          "text-destructive text-sm",
          className
        )}
      >
        <div className="font-medium mb-1">Mermaid 문법 오류</div>
        <div className="text-xs opacity-80">{error}</div>
      </div>
    );
  }

  // 다이어그램 표시
  return (
    <div
      data-testid="mermaid-container"
      className={cn(
        "mermaid-container overflow-auto rounded-lg bg-muted/20 p-4",
        theme === "dark" && "dark",
        className
      )}
    >
      {svg && (
        <div
          data-testid="mermaid-diagram"
          className="flex justify-center [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </div>
  );
}

/**
 * MermaidRenderer Props
 */
export interface MermaidRendererProps {
  /** Mermaid 코드 */
  code: string;
  /** 모드 (edit/view) */
  mode: "edit" | "view";
  /** 코드 변경 콜백 */
  onChange?: (code: string) => void;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * MermaidRenderer 컴포넌트
 *
 * 편집/뷰 모드를 지원하는 Mermaid 렌더러
 * - edit: 코드 에디터 + 미리보기 분할
 * - view: 다이어그램만 표시
 *
 * @param props - MermaidRendererProps
 * @returns Mermaid 렌더러
 */
export function MermaidRenderer({
  code,
  mode,
  onChange,
  className,
}: MermaidRendererProps) {
  const [localCode, setLocalCode] = React.useState(code);

  // 외부 코드 변경 시 동기화
  React.useEffect(() => {
    setLocalCode(code);
  }, [code]);

  /**
   * 코드 변경 핸들러
   */
  const handleCodeChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newCode = e.target.value;
      setLocalCode(newCode);
      onChange?.(newCode);
    },
    [onChange]
  );

  // 뷰 모드
  if (mode === "view") {
    return <MermaidBlock code={localCode} className={className} />;
  }

  // 편집 모드 - 코드 + 미리보기 분할
  return (
    <div className={cn("grid grid-cols-2 gap-4", className)}>
      {/* 코드 에디터 */}
      <div className="flex flex-col">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          Mermaid 코드
        </div>
        <textarea
          data-testid="mermaid-code-editor"
          value={localCode}
          onChange={handleCodeChange}
          className={cn(
            "flex-1 min-h-[200px] p-3 rounded-lg",
            "bg-muted/30 border border-border",
            "font-mono text-sm",
            "focus:outline-none focus:ring-2 focus:ring-ring",
            "resize-none"
          )}
          placeholder="graph TD
  A[Start] --> B{Decision}
  B -->|Yes| C[OK]
  B -->|No| D[End]"
        />
      </div>

      {/* 미리보기 */}
      <div className="flex flex-col">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          미리보기
        </div>
        <div
          data-testid="mermaid-preview"
          className="flex-1 min-h-[200px] rounded-lg border border-border overflow-hidden"
        >
          <MermaidBlock code={localCode} />
        </div>
      </div>
    </div>
  );
}

export default MermaidBlock;
