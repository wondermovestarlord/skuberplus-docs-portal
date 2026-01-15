"use client";

/**
 * NewDocumentForm - 새 문서 생성 폼
 *
 * 클라이언트 컴포넌트로 TipTap 에디터 통합
 * - 제목 입력
 * - 콘텐츠 편집 (TipTap)
 * - 부모 폴더 선택
 * - 발행 상태 토글
 * - 폴더 여부 토글
 *
 * @see 02-prd.md - F-001 문서 생성
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { DocumentEditor } from "@/components/editor/document-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Save, ArrowLeft, FolderPlus, FileText } from "lucide-react";

/**
 * Product 타입
 */
interface Product {
  id: string;
  name: string;
  slug: string;
}

/**
 * Folder 타입
 */
interface Folder {
  id: string;
  title: string;
  parentId: string | null;
}

/**
 * NewDocumentForm Props
 */
interface NewDocumentFormProps {
  product: Product;
  folders: Folder[];
}

/**
 * NewDocumentForm 컴포넌트
 *
 * @param props - NewDocumentFormProps
 * @returns 새 문서 생성 폼
 */
export function NewDocumentForm({ product, folders }: NewDocumentFormProps) {
  const router = useRouter();

  // 폼 상태
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [parentId, setParentId] = React.useState<string | null>(null);
  const [isFolder, setIsFolder] = React.useState(false);
  const [isPublished, setIsPublished] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  /**
   * 문서 저장 핸들러
   */
  const handleSave = React.useCallback(async () => {
    // 제목 필수 검증
    if (!title.trim()) {
      setError("제목을 입력해주세요.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content,
          productId: product.id,
          parentId,
          isFolder,
          isPublished,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "문서 생성에 실패했습니다.");
      }

      const data = await response.json();

      // 생성 성공 시 문서 편집 페이지로 이동
      router.push(`/admin/${product.slug}/${data.document.slug}/edit`);
      router.refresh();
    } catch (err) {
      console.error("Document creation failed:", err);
      setError(err instanceof Error ? err.message : "문서 생성에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  }, [title, content, product, parentId, isFolder, isPublished, router]);

  /**
   * 콘텐츠 변경 핸들러 (에디터에서 호출)
   */
  const handleContentChange = React.useCallback((newContent: string) => {
    setContent(newContent);
  }, []);

  /**
   * 뒤로 가기 핸들러
   */
  const handleBack = React.useCallback(() => {
    router.push(`/admin/${product.slug}`);
  }, [router, product.slug]);

  return (
    <div className="space-y-6">
      {/* 상단 액션 버튼 */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={handleBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </Button>

        <div className="flex items-center gap-2">
          <Button onClick={handleSave} disabled={isSaving} className="gap-2">
            <Save className="h-4 w-4" />
            {isSaving ? "저장 중..." : "저장"}
          </Button>
        </div>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* 문서 설정 영역 */}
      <div className="bg-card rounded-lg border p-6 space-y-4">
        {/* 제목 입력 */}
        <div className="space-y-2">
          <Label htmlFor="title">문서 제목 *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="문서 제목을 입력하세요"
            className="text-lg"
          />
        </div>

        {/* 문서 유형 선택 */}
        <div className="space-y-2">
          <Label>문서 유형</Label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setIsFolder(false)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md border transition-colors",
                !isFolder
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted"
              )}
            >
              <FileText className="h-4 w-4" />
              문서
            </button>
            <button
              type="button"
              onClick={() => setIsFolder(true)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md border transition-colors",
                isFolder
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted"
              )}
            >
              <FolderPlus className="h-4 w-4" />
              폴더
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            폴더는 다른 문서를 담는 컨테이너 역할을 합니다.
          </p>
        </div>

        {/* 부모 폴더 선택 */}
        {folders.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="parentId">상위 폴더</Label>
            <select
              id="parentId"
              value={parentId || ""}
              onChange={(e) => setParentId(e.target.value || null)}
              className={cn(
                "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2",
                "text-sm ring-offset-background",
                "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              )}
            >
              <option value="">최상위 (루트)</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.parentId ? "└ " : ""}{folder.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 발행 상태 토글 */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={isPublished}
            onClick={() => setIsPublished(!isPublished)}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
              isPublished ? "bg-primary" : "bg-muted"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                isPublished ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
          <Label className="cursor-pointer" onClick={() => setIsPublished(!isPublished)}>
            {isPublished ? "발행됨 (공개)" : "초안 (비공개)"}
          </Label>
        </div>
      </div>

      {/* 콘텐츠 에디터 (폴더가 아닐 때만) */}
      {!isFolder && (
        <div className="space-y-2">
          <Label>문서 내용</Label>
          <DocumentEditor
            documentId="new"
            initialContent={content}
            onSave={handleContentChange}
            autoSaveInterval={0} // 자동 저장 비활성화 (수동 저장만)
            placeholder="문서 내용을 입력하세요... (마크다운 지원)"
          />
        </div>
      )}

      {/* 하단 저장 버튼 (중복) */}
      <div className="flex justify-end pt-4 border-t">
        <Button onClick={handleSave} disabled={isSaving} size="lg" className="gap-2">
          <Save className="h-4 w-4" />
          {isSaving ? "저장 중..." : "문서 저장"}
        </Button>
      </div>
    </div>
  );
}

export default NewDocumentForm;
