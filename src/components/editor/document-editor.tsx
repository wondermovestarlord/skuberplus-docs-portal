"use client";

/**
 * DocumentEditor - Markdown 전용 문서 편집기
 *
 * Markdown 편집기 + 이미지 업로드 기능
 * - 순수 Markdown 편집
 * - 이미지 업로드 및 삽입
 * - 저장/자동 저장 기능
 *
 * @see TASK-048 - DocumentEditor 통합 컴포넌트
 */
import * as React from "react";
import { ImageIcon, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * DocumentEditor Props
 */
export interface DocumentEditorProps {
  /** 문서 ID */
  documentId: string;
  /** 초기 Markdown 콘텐츠 */
  initialContent: string;
  /** 저장 콜백 (Markdown 문자열 전달) */
  onSave: (content: string) => void | Promise<void>;
  /** 콘텐츠 변경 콜백 */
  onChange?: (content: string) => void;
  /** 읽기 전용 모드 */
  readOnly?: boolean;
  /** 로딩 상태 */
  isLoading?: boolean;
  /** 자동 저장 간격 (ms) */
  autoSaveInterval?: number;
  /** placeholder 텍스트 */
  placeholder?: string;
  /** 추가 CSS 클래스 */
  className?: string;
  /** 하단 저장 버튼 표시 여부 */
  showSaveButton?: boolean;
}

/**
 * DocumentEditor 컴포넌트 - Markdown 전용
 *
 * @param props - DocumentEditorProps
 * @returns Markdown 편집기 컴포넌트
 */
export function DocumentEditor({
  documentId,
  initialContent,
  onSave,
  onChange,
  readOnly = false,
  isLoading = false,
  autoSaveInterval = 30000, // 30초
  placeholder = "Markdown 문서를 작성하세요...",
  className,
  showSaveButton = true,
}: DocumentEditorProps) {
  const [isSaving, setIsSaving] = React.useState(false);
  const [lastSaved, setLastSaved] = React.useState<Date | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [content, setContent] = React.useState(initialContent);
  const lastContentRef = React.useRef<string>(initialContent);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // initialContent 변경 시 내용 업데이트
  React.useEffect(() => {
    if (initialContent !== lastContentRef.current) {
      setContent(initialContent);
      lastContentRef.current = initialContent;
    }
  }, [initialContent]);

  /**
   * 콘텐츠 변경 핸들러
   */
  const handleContentChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newContent = e.target.value;
      setContent(newContent);
      if (onChange) {
        onChange(newContent);
      }
    },
    [onChange]
  );

  /**
   * 저장 함수
   */
  const handleSave = React.useCallback(async () => {
    if (readOnly) return;

    setIsSaving(true);

    try {
      await onSave(content);
      lastContentRef.current = content;
      setLastSaved(new Date());
    } catch (error) {
      console.error("저장 실패:", error);
    } finally {
      setIsSaving(false);
    }
  }, [content, readOnly, onSave]);

  /**
   * 자동 저장
   */
  React.useEffect(() => {
    if (readOnly || autoSaveInterval <= 0) return;

    const interval = setInterval(() => {
      if (content !== lastContentRef.current) {
        handleSave();
      }
    }, autoSaveInterval);

    return () => clearInterval(interval);
  }, [content, readOnly, autoSaveInterval, handleSave]);

  /**
   * Ctrl+S 단축키
   */
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  /**
   * 이미지 업로드 핸들러
   */
  const handleImageUpload = React.useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // 이미지 파일 확인
      if (!file.type.startsWith("image/")) {
        alert("이미지 파일만 업로드할 수 있습니다.");
        return;
      }

      // 파일 크기 제한 (10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert("파일 크기는 10MB 이하여야 합니다.");
        return;
      }

      setIsUploading(true);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "업로드에 실패했습니다.");
        }

        const data = await response.json();
        const imageUrl = data.url;

        // 현재 커서 위치에 이미지 Markdown 삽입
        const textarea = textareaRef.current;
        if (textarea) {
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const text = content;
          const imageMarkdown = `![${file.name}](${imageUrl})`;

          const newContent =
            text.substring(0, start) + imageMarkdown + text.substring(end);

          setContent(newContent);
          if (onChange) {
            onChange(newContent);
          }

          // 커서 위치 조정
          setTimeout(() => {
            const newPosition = start + imageMarkdown.length;
            textarea.setSelectionRange(newPosition, newPosition);
            textarea.focus();
          }, 0);
        }
      } catch (error) {
        console.error("이미지 업로드 실패:", error);
        alert(
          error instanceof Error ? error.message : "이미지 업로드에 실패했습니다."
        );
      } finally {
        setIsUploading(false);
        // 파일 input 초기화
        if (e.target) {
          e.target.value = "";
        }
      }
    },
    [content, onChange]
  );

  /**
   * 이미지 버튼 클릭 핸들러
   */
  const handleImageButtonClick = React.useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  /**
   * 드래그 앤 드롭 이미지 업로드
   */
  const handleDrop = React.useCallback(
    async (e: React.DragEvent<HTMLTextAreaElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const files = e.dataTransfer.files;
      if (files.length === 0) return;

      const file = files[0];

      // 이미지 파일 확인
      if (!file.type.startsWith("image/")) {
        return;
      }

      // 가짜 이벤트 생성하여 handleImageUpload 재사용
      const fakeEvent = {
        target: { files: [file], value: "" },
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      await handleImageUpload(fakeEvent);
    },
    [handleImageUpload]
  );

  /**
   * 드래그 오버 핸들러
   */
  const handleDragOver = React.useCallback(
    (e: React.DragEvent<HTMLTextAreaElement>) => {
      e.preventDefault();
      e.stopPropagation();
    },
    []
  );

  // 로딩 상태
  if (isLoading) {
    return (
      <div
        data-testid="editor-loading"
        className="flex items-center justify-center min-h-[400px]"
      >
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div
      className={cn("border border-border rounded-lg overflow-hidden", className)}
    >
      {/* 툴바 영역 */}
      {!readOnly && (
        <div className="flex items-center justify-between border-b border-border px-3 py-2 bg-muted/30">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Markdown
            </span>
          </div>

          {/* 이미지 업로드 버튼 */}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleImageButtonClick}
              disabled={isUploading}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded",
                "bg-muted hover:bg-muted/80 transition-colors",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
              title="이미지 업로드"
            >
              {isUploading ? (
                <>
                  <Upload className="h-3.5 w-3.5 animate-pulse" />
                  업로드 중...
                </>
              ) : (
                <>
                  <ImageIcon className="h-3.5 w-3.5" />
                  이미지 추가
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 에디터 영역 */}
      <div className="p-4">
        <textarea
          ref={textareaRef}
          data-testid="markdown-editor"
          value={content}
          onChange={handleContentChange}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          readOnly={readOnly}
          className={cn(
            "w-full min-h-[400px] p-0",
            "bg-transparent font-mono text-sm",
            "focus:outline-none resize-none",
            "placeholder:text-muted-foreground"
          )}
          placeholder={placeholder}
        />
      </div>

      {/* 하단 액션 바 (읽기 전용이 아니고 showSaveButton이 true일 때만) */}
      {!readOnly && showSaveButton && (
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/30">
          <div className="text-xs text-muted-foreground">
            {lastSaved && (
              <span>마지막 저장: {lastSaved.toLocaleTimeString()}</span>
            )}
            <span className="ml-4 text-muted-foreground/50">
              💡 이미지를 드래그 앤 드롭하여 추가할 수 있습니다
            </span>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium",
              "bg-primary text-primary-foreground",
              "hover:bg-primary/90 transition-colors",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          >
            {isSaving ? "저장 중..." : "저장"}
          </button>
        </div>
      )}
    </div>
  );
}

export default DocumentEditor;
