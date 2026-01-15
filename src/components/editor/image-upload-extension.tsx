"use client";

/**
 * ImageUploadExtension - 이미지 업로드 확장 기능
 *
 * TipTap 에디터용 이미지 업로드 기능
 * - 드래그앤드롭 업로드
 * - 붙여넣기 업로드
 * - 파일 선택 업로드
 *
 * @see TASK-046 - 이미지 업로드 확장
 */
import * as React from "react";
import Image from "@tiptap/extension-image";
import { cn } from "@/lib/utils";

/**
 * 이미지 업로드 결과 타입
 */
export interface UploadResult {
  url: string;
}

/**
 * 이미지 업로드 함수
 *
 * @param file - 업로드할 파일
 * @returns 업로드된 이미지 URL 또는 null
 */
export async function uploadImage(file: File): Promise<string | null> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      console.error("이미지 업로드 실패:", response.status);
      return null;
    }

    const data: UploadResult = await response.json();
    return data.url;
  } catch (error) {
    console.error("이미지 업로드 에러:", error);
    return null;
  }
}

/**
 * TipTap Image Extension 설정
 */
export const ImageExtension = Image.configure({
  inline: false,
  allowBase64: false,
  HTMLAttributes: {
    class: "rounded-lg max-w-full h-auto",
  },
});

/**
 * ImageUploadWrapper Props
 */
export interface ImageUploadWrapperProps {
  /** 업로드 완료 콜백 */
  onUpload: (url: string) => void;
  /** 업로드 중 콜백 */
  onUploading?: () => void;
  /** 에러 콜백 */
  onError?: (error: string) => void;
  /** 추가 CSS 클래스 */
  className?: string;
}

/**
 * ImageUploadWrapper 컴포넌트
 *
 * 드래그앤드롭/파일 선택을 통한 이미지 업로드 UI
 *
 * @param props - ImageUploadWrapperProps
 * @returns 이미지 업로드 래퍼 컴포넌트
 */
export function ImageUploadWrapper({
  onUpload,
  onUploading,
  onError,
  className,
}: ImageUploadWrapperProps) {
  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  /**
   * 파일 업로드 처리
   */
  const handleUpload = React.useCallback(
    async (file: File) => {
      // 이미지 파일 검증
      if (!file.type.startsWith("image/")) {
        onError?.("이미지 파일만 업로드 가능합니다.");
        return;
      }

      // 파일 크기 검증 (5MB)
      if (file.size > 5 * 1024 * 1024) {
        onError?.("파일 크기는 5MB를 초과할 수 없습니다.");
        return;
      }

      setIsUploading(true);
      onUploading?.();

      const url = await uploadImage(file);

      setIsUploading(false);

      if (url) {
        onUpload(url);
      } else {
        onError?.("이미지 업로드에 실패했습니다.");
      }
    },
    [onUpload, onUploading, onError]
  );

  /**
   * 드래그 이벤트 핸들러
   */
  const handleDragEnter = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleUpload(files[0]);
      }
    },
    [handleUpload]
  );

  /**
   * 파일 선택 핸들러
   */
  const handleFileChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleUpload(files[0]);
      }
      // 같은 파일 재선택 가능하도록 초기화
      e.target.value = "";
    },
    [handleUpload]
  );

  return (
    <div
      className={cn(
        "relative border-2 border-dashed rounded-lg p-6 text-center",
        "transition-colors cursor-pointer",
        isDragging
          ? "border-primary bg-primary/10"
          : "border-muted-foreground/25 hover:border-muted-foreground/50",
        isUploading && "opacity-50 pointer-events-none",
        className
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {isUploading ? (
        <div className="flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <p className="text-sm text-muted-foreground">업로드 중...</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className="text-3xl">🖼️</div>
          <p className="text-sm text-muted-foreground">
            이미지를 드래그하거나 클릭하여 업로드
          </p>
          <p className="text-xs text-muted-foreground/70">
            PNG, JPG, GIF (최대 5MB)
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * 에디터에 드롭 핸들러 추가하는 유틸리티
 */
export function createEditorDropHandler(
  onUpload: (url: string) => void,
  onError?: (error: string) => void
) {
  return async (e: DragEvent): Promise<boolean> => {
    const file = e.dataTransfer?.files[0];
    if (!file || !file.type.startsWith("image/")) {
      return false;
    }

    e.preventDefault();
    const url = await uploadImage(file);

    if (url) {
      onUpload(url);
      return true;
    } else {
      onError?.("이미지 업로드에 실패했습니다.");
      return false;
    }
  };
}

/**
 * 에디터에 붙여넣기 핸들러 추가하는 유틸리티
 */
export function createEditorPasteHandler(
  onUpload: (url: string) => void,
  onError?: (error: string) => void
) {
  return async (e: ClipboardEvent): Promise<boolean> => {
    const items = e.clipboardData?.items;
    if (!items) return false;

    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const url = await uploadImage(file);

          if (url) {
            onUpload(url);
            return true;
          } else {
            onError?.("이미지 업로드에 실패했습니다.");
            return false;
          }
        }
      }
    }

    return false;
  };
}

export default ImageUploadWrapper;
