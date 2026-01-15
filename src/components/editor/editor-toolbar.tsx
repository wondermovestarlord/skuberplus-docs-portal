"use client";

/**
 * EditorToolbar - 에디터 툴바 컴포넌트
 *
 * TipTap 에디터 서식 도구 모음
 * - Bold, Italic, Strikethrough
 * - H1, H2, H3 헤딩
 * - 순서/비순서 리스트
 * - 코드 블록, 인용문
 * - Mermaid 다이어그램
 *
 * @see TASK-045 - 에디터 툴바 컴포넌트
 */
import * as React from "react";
import type { Editor } from "@tiptap/react";
import { GitBranch, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadImage } from "./image-upload-extension";

/**
 * EditorToolbar Props
 */
export interface EditorToolbarProps {
  /** TipTap Editor 인스턴스 */
  editor: Editor | null;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * 툴바 버튼 컴포넌트
 */
interface ToolbarButtonProps {
  onClick: () => void;
  isActive: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({
  onClick,
  isActive,
  disabled = false,
  title,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      data-active={isActive}
      className={cn(
        "p-2 rounded text-sm font-medium transition-colors",
        "hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        isActive && "bg-muted text-primary"
      )}
    >
      {children}
    </button>
  );
}

/**
 * 툴바 구분선 컴포넌트
 */
function ToolbarDivider() {
  return <div className="w-px h-6 bg-border mx-1" />;
}

/**
 * EditorToolbar 컴포넌트
 *
 * @param props - EditorToolbarProps
 * @returns 에디터 툴바 컴포넌트
 */
export function EditorToolbar({ editor, className }: EditorToolbarProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = React.useState(false);

  /**
   * 이미지 업로드 핸들러
   */
  const handleImageUpload = React.useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !editor) return;

      setIsUploading(true);

      try {
        const url = await uploadImage(file);
        if (url) {
          editor.chain().focus().setImage({ src: url }).run();
        } else {
          alert("이미지 업로드에 실패했습니다.");
        }
      } catch (error) {
        console.error("Image upload error:", error);
        alert("이미지 업로드 중 오류가 발생했습니다.");
      } finally {
        setIsUploading(false);
        // 같은 파일 재선택 가능하도록 초기화
        e.target.value = "";
      }
    },
    [editor]
  );

  if (!editor) {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="에디터 서식 도구"
      className={cn(
        "flex flex-wrap items-center gap-1 p-2",
        "border-b border-border bg-muted/30",
        className
      )}
    >
      {/* 텍스트 서식 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive("bold")}
        title="굵게 (Ctrl+B)"
      >
        <span className="font-bold">B</span>
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive("italic")}
        title="기울임 (Ctrl+I)"
      >
        <span className="italic">I</span>
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive("strike")}
        title="취소선"
      >
        <span className="line-through">S</span>
      </ToolbarButton>

      <ToolbarDivider />

      {/* 헤딩 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        isActive={editor.isActive("heading", { level: 1 })}
        title="제목 1"
      >
        H1
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        isActive={editor.isActive("heading", { level: 2 })}
        title="제목 2"
      >
        H2
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        isActive={editor.isActive("heading", { level: 3 })}
        title="제목 3"
      >
        H3
      </ToolbarButton>

      <ToolbarDivider />

      {/* 리스트 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive("bulletList")}
        title="글머리 기호 목록"
      >
        • −
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive("orderedList")}
        title="번호 매기기 목록"
      >
        1.
      </ToolbarButton>

      <ToolbarDivider />

      {/* 코드/인용문 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        isActive={editor.isActive("codeBlock")}
        title="코드 블록"
      >
        {"</>"}
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive("blockquote")}
        title="인용문"
      >
        &quot;
      </ToolbarButton>

      <ToolbarDivider />

      {/* Mermaid 다이어그램 */}
      <ToolbarButton
        onClick={() => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (editor.commands as any).insertMermaid("graph TD\n  A[Start] --> B[End]");
        }}
        isActive={editor.isActive("mermaidBlock")}
        title="Mermaid 다이어그램 삽입"
      >
        <GitBranch className="h-4 w-4" />
      </ToolbarButton>

      {/* 이미지 업로드 */}
      <ToolbarButton
        onClick={() => fileInputRef.current?.click()}
        isActive={false}
        disabled={isUploading}
        title="이미지 삽입"
      >
        <ImageIcon className="h-4 w-4" />
      </ToolbarButton>

      {/* 숨겨진 파일 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />
    </div>
  );
}

export default EditorToolbar;
