"use client";

/**
 * TipTap Mermaid Node Extension
 *
 * TipTap 에디터용 Mermaid 다이어그램 노드 확장
 * - 편집 모드: 코드 에디터 + 실시간 미리보기
 * - 뷰 모드: 렌더링된 다이어그램만 표시
 * - 다양한 다이어그램 타입 지원
 *
 * @see TASK-047 - Mermaid 확장 (다이어그램 렌더링)
 * @see PRD F-014 - Mermaid 코드 블록 → 다이어그램 렌더링
 */
import * as React from "react";
import { Node, mergeAttributes, RawCommands } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { cn } from "@/lib/utils";
import { MermaidBlock } from "./mermaid-extension";

/**
 * TipTap 커맨드 타입 확장
 */
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mermaidBlock: {
      insertMermaid: (code?: string) => ReturnType;
    };
  }
}

/**
 * Mermaid 다이어그램 타입 정의
 */
const DIAGRAM_TYPES = [
  { value: "flowchart", label: "Flowchart", template: "graph TD\n  A[Start] --> B[End]" },
  { value: "sequence", label: "Sequence", template: "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi" },
  { value: "class", label: "Class", template: "classDiagram\n  Class01 <|-- Class02" },
  { value: "state", label: "State", template: "stateDiagram-v2\n  [*] --> State1\n  State1 --> [*]" },
  { value: "er", label: "ER Diagram", template: "erDiagram\n  CUSTOMER ||--o{ ORDER : places" },
  { value: "gantt", label: "Gantt", template: "gantt\n  title A Gantt\n  section Section\n  Task :a1, 2024-01-01, 30d" },
] as const;

/**
 * MermaidNodeView Props
 */
export interface MermaidNodeViewProps {
  /** Mermaid 코드 */
  code: string;
  /** 선택 상태 */
  selected: boolean;
  /** 코드 변경 콜백 */
  onCodeChange: (code: string) => void;
  /** 삭제 콜백 */
  onDelete: () => void;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * MermaidNodeView 컴포넌트
 *
 * TipTap 에디터 내 Mermaid 노드의 뷰 컴포넌트
 *
 * @param props - MermaidNodeViewProps
 * @returns Mermaid 노드 뷰
 */
export function MermaidNodeView({
  code,
  selected,
  onCodeChange,
  onDelete,
  className,
}: MermaidNodeViewProps) {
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
      onCodeChange(newCode);
    },
    [onCodeChange]
  );

  /**
   * 다이어그램 타입 변경 핸들러
   */
  const handleTypeChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const type = DIAGRAM_TYPES.find((t) => t.value === e.target.value);
      if (type) {
        setLocalCode(type.template);
        onCodeChange(type.template);
      }
    },
    [onCodeChange]
  );

  // 빈 코드 상태
  if (!code.trim() && !selected) {
    return (
      <div
        data-testid="mermaid-node"
        className={cn(
          "my-4 border border-dashed border-muted-foreground/30 rounded-lg",
          className
        )}
      >
        <div
          data-testid="mermaid-node-empty"
          className="flex items-center justify-center p-8 text-muted-foreground text-sm"
        >
          Mermaid 다이어그램을 클릭하여 편집하세요
        </div>
      </div>
    );
  }

  // 편집 모드 (선택됨)
  if (selected) {
    return (
      <div
        data-testid="mermaid-node"
        className={cn(
          "my-4 border-2 border-primary rounded-lg overflow-hidden",
          className
        )}
      >
        {/* 툴바 */}
        <div
          data-testid="mermaid-toolbar"
          className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Mermaid Diagram
            </span>
            <select
              data-testid="mermaid-type-select"
              onChange={handleTypeChange}
              className="text-xs bg-background border border-border rounded px-2 py-1"
              defaultValue=""
            >
              <option value="" disabled>
                템플릿 선택...
              </option>
              {DIAGRAM_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <button
            data-testid="mermaid-delete-button"
            onClick={onDelete}
            className="text-xs text-destructive hover:text-destructive/80 px-2 py-1"
          >
            삭제
          </button>
        </div>

        {/* 편집 영역 */}
        <div
          data-testid="mermaid-node-editor"
          className="grid grid-cols-2 gap-0"
        >
          {/* 코드 에디터 */}
          <div className="border-r border-border">
            <div className="px-3 py-1 text-xs text-muted-foreground bg-muted/30 border-b border-border">
              코드
            </div>
            <textarea
              data-testid="mermaid-code-input"
              value={localCode}
              onChange={handleCodeChange}
              className={cn(
                "w-full min-h-[200px] p-3",
                "bg-background font-mono text-sm",
                "focus:outline-none resize-none"
              )}
              placeholder="Mermaid 코드를 입력하세요..."
            />
          </div>

          {/* 미리보기 */}
          <div>
            <div className="px-3 py-1 text-xs text-muted-foreground bg-muted/30 border-b border-border">
              미리보기
            </div>
            <div
              data-testid="mermaid-preview-panel"
              className="min-h-[200px] p-2"
            >
              <MermaidBlock code={localCode} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 미리보기 모드 (선택 안됨)
  return (
    <div
      data-testid="mermaid-node"
      className={cn(
        "my-4 border border-border rounded-lg overflow-hidden",
        "hover:border-primary/50 transition-colors cursor-pointer",
        className
      )}
    >
      <div data-testid="mermaid-node-preview" className="p-4">
        <MermaidBlock code={localCode} />
      </div>
    </div>
  );
}

/**
 * TipTap NodeView 래퍼 컴포넌트
 *
 * TipTap의 NodeViewWrapper를 사용하여 노드 뷰를 래핑
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function MermaidNodeViewWrapper(props: any) {
  const { node, selected, updateAttributes, deleteNode } = props;

  const handleCodeChange = React.useCallback(
    (code: string) => {
      updateAttributes({ code });
    },
    [updateAttributes]
  );

  return (
    <NodeViewWrapper>
      <MermaidNodeView
        code={node.attrs.code || ""}
        selected={selected}
        onCodeChange={handleCodeChange}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  );
}

/**
 * MermaidNodeExtension
 *
 * TipTap용 Mermaid 노드 확장
 */
export const MermaidNodeExtension = Node.create({
  name: "mermaidBlock",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      code: {
        default: "",
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="mermaid"]',
      },
      {
        tag: "pre.language-mermaid",
        getAttrs: (node) => {
          if (typeof node === "string") return {};
          const el = node as HTMLElement;
          return { code: el.textContent || "" };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "mermaid" }),
      ["pre", { class: "language-mermaid" }, HTMLAttributes.code],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeViewWrapper);
  },

  addCommands() {
    return {
      insertMermaid:
        (code = "") =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { code },
          });
        },
    };
  },
});

export default MermaidNodeExtension;
