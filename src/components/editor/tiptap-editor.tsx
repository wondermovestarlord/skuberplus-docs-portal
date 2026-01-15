"use client";

/**
 * TipTapEditor - WYSIWYG 에디터 컴포넌트
 *
 * TipTap 기반 리치 텍스트 에디터
 * - StarterKit 기본 기능 (볼드, 이탤릭, 리스트 등)
 * - Placeholder 확장
 * - 마크다운 호환 출력
 *
 * @see TASK-044 - TipTap 에디터 기본 컴포넌트
 */
import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { cn } from "@/lib/utils";

/**
 * TipTapEditor Props
 */
export interface TipTapEditorProps {
  /** 초기 HTML 콘텐츠 */
  content?: string;
  /** 편집 가능 여부 */
  editable?: boolean;
  /** placeholder 텍스트 */
  placeholder?: string;
  /** 추가 CSS 클래스 */
  className?: string;
  /** 내용 변경 콜백 */
  onChange?: (content: string) => void;
  /** 포커스 콜백 */
  onFocus?: () => void;
  /** 블러 콜백 */
  onBlur?: () => void;
}

/**
 * TipTapEditor 컴포넌트
 *
 * @param props - TipTapEditorProps
 * @returns TipTap 기반 에디터 컴포넌트
 */
export function TipTapEditor({
  content = "",
  editable = true,
  placeholder = "내용을 입력하세요...",
  className,
  onChange,
  onFocus,
  onBlur,
}: TipTapEditorProps) {
  /**
   * TipTap 에디터 인스턴스 생성
   */
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // 기본 설정 사용
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty",
      }),
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
    onFocus: () => {
      onFocus?.();
    },
    onBlur: () => {
      onBlur?.();
    },
    editorProps: {
      attributes: {
        class: cn(
          "prose prose-sm sm:prose lg:prose-lg dark:prose-invert",
          "focus:outline-none min-h-[200px] max-w-none"
        ),
      },
    },
    // SSR 대응
    immediatelyRender: false,
  });

  // content prop 변경 시 에디터 내용 업데이트
  React.useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // editable prop 변경 시 에디터 상태 업데이트
  React.useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editable, editor]);

  return (
    <div
      data-testid="tiptap-editor-container"
      className={cn(
        "rounded-md border border-input bg-background",
        "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        className
      )}
    >
      <EditorContent
        editor={editor}
        className={cn(
          "p-4",
          "[&_.ProseMirror]:outline-none",
          "[&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]",
          "[&_.is-editor-empty:first-child::before]:text-muted-foreground",
          "[&_.is-editor-empty:first-child::before]:float-left",
          "[&_.is-editor-empty:first-child::before]:h-0",
          "[&_.is-editor-empty:first-child::before]:pointer-events-none"
        )}
      />
    </div>
  );
}

export default TipTapEditor;
