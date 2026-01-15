"use client";

/**
 * EditDocumentForm - 문서 편집 폼
 *
 * 클라이언트 컴포넌트로 TipTap 에디터 통합
 * - 제목 수정
 * - 콘텐츠 편집 (TipTap)
 * - 부모 폴더 변경
 * - 발행 상태 토글
 * - 자동 저장 지원
 * - 문서 삭제 기능
 *
 * @see 02-prd.md - F-003 문서 수정
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { DocumentEditor } from "@/components/editor/document-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Save, ArrowLeft, Trash2, Eye, EyeOff } from "lucide-react";

/**
 * Product 타입
 */
interface Product {
  id: string;
  name: string;
  slug: string;
}

/**
 * Document 타입
 */
interface Document {
  id: string;
  title: string;
  slug: string;
  content: string;
  isFolder: boolean;
  isPublished: boolean;
  parentId: string | null;
  order: number;
  updatedAt: Date;
  updater: { name: string | null; email: string } | null;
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
 * EditDocumentForm Props
 */
interface EditDocumentFormProps {
  product: Product;
  document: Document;
  folders: Folder[];
}

/**
 * EditDocumentForm 컴포넌트
 *
 * @param props - EditDocumentFormProps
 * @returns 문서 편집 폼
 */
export function EditDocumentForm({ product, document, folders }: EditDocumentFormProps) {
  const router = useRouter();

  // 폼 상태
  const [title, setTitle] = React.useState(document.title);
  const [content, setContent] = React.useState(document.content);
  const [parentId, setParentId] = React.useState<string | null>(document.parentId);
  const [isPublished, setIsPublished] = React.useState(document.isPublished);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastSaved, setLastSaved] = React.useState<Date | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  /**
   * 문서 저장 핸들러
   */
  const handleSave = React.useCallback(async (newContent?: string) => {
    // 제목 필수 검증
    if (!title.trim()) {
      setError("제목을 입력해주세요.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content: newContent ?? content,
          parentId,
          isPublished,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "문서 저장에 실패했습니다.");
      }

      setLastSaved(new Date());
      if (newContent !== undefined) {
        setContent(newContent);
      }
    } catch (err) {
      console.error("Document save failed:", err);
      setError(err instanceof Error ? err.message : "문서 저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  }, [document.id, title, content, parentId, isPublished]);

  /**
   * 문서 삭제 핸들러
   */
  const handleDelete = React.useCallback(async () => {
    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "문서 삭제에 실패했습니다.");
      }

      // 삭제 성공 시 목록으로 이동
      router.push(`/admin/${product.slug}`);
      router.refresh();
    } catch (err) {
      console.error("Document delete failed:", err);
      setError(err instanceof Error ? err.message : "문서 삭제에 실패했습니다.");
      setIsDeleting(false);
    }
  }, [document.id, product.slug, router]);

  /**
   * 뒤로 가기 핸들러
   */
  const handleBack = React.useCallback(() => {
    router.push(`/admin/${product.slug}`);
  }, [router, product.slug]);

  /**
   * 미리보기 핸들러
   */
  const handlePreview = React.useCallback(() => {
    window.open(`/${product.slug}/${document.slug}`, "_blank");
  }, [product.slug, document.slug]);

  /**
   * 발행 상태 토글 핸들러
   */
  const handlePublishToggle = React.useCallback(async () => {
    const newPublished = !isPublished;
    setIsPublished(newPublished);

    // 즉시 저장
    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: newPublished }),
      });

      if (!response.ok) {
        throw new Error("발행 상태 변경에 실패했습니다.");
      }

      setLastSaved(new Date());
    } catch (err) {
      setIsPublished(!newPublished); // 롤백
      setError(err instanceof Error ? err.message : "발행 상태 변경에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  }, [document.id, isPublished]);

  return (
    <div className="space-y-6">
      {/* 상단 액션 버튼 */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={handleBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </Button>

        <div className="flex items-center gap-2">
          {/* 미리보기 버튼 */}
          <Button variant="outline" onClick={handlePreview} className="gap-2">
            <Eye className="h-4 w-4" />
            미리보기
          </Button>

          {/* 발행 토글 버튼 */}
          <Button
            variant={isPublished ? "default" : "outline"}
            onClick={handlePublishToggle}
            className="gap-2"
          >
            {isPublished ? (
              <>
                <Eye className="h-4 w-4" />
                발행됨
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" />
                초안
              </>
            )}
          </Button>

          {/* 저장 버튼 */}
          <Button onClick={() => handleSave()} disabled={isSaving} className="gap-2">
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

      {/* 저장 상태 표시 */}
      {lastSaved && (
        <div className="text-xs text-muted-foreground text-right">
          마지막 저장: {lastSaved.toLocaleTimeString("ko-KR")}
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

        {/* 부모 폴더 선택 */}
        {folders.length > 0 && !document.isFolder && (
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

        {/* 메타 정보 */}
        <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
          <span>
            최종 수정: {new Date(document.updatedAt).toLocaleString("ko-KR")}
            {document.updater?.name && ` (${document.updater.name})`}
          </span>
          <span className="font-mono text-xs">slug: {document.slug}</span>
        </div>
      </div>

      {/* 콘텐츠 에디터 (폴더가 아닐 때만) */}
      {!document.isFolder && (
        <div className="space-y-2">
          <Label>문서 내용</Label>
          <DocumentEditor
            documentId={document.id}
            initialContent={content}
            onSave={handleSave}
            autoSaveInterval={30000} // 30초 자동 저장
            placeholder="문서 내용을 입력하세요... (마크다운 지원)"
          />
        </div>
      )}

      {/* 위험 영역 */}
      <div className="bg-destructive/5 rounded-lg border border-destructive/20 p-6 space-y-4">
        <h3 className="text-lg font-semibold text-destructive">위험 영역</h3>

        {showDeleteConfirm ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              정말로 &quot;{document.title}&quot; 문서를 삭제하시겠습니까?
              이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {isDeleting ? "삭제 중..." : "삭제 확인"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
              >
                취소
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            onClick={() => setShowDeleteConfirm(true)}
            className="gap-2 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            문서 삭제
          </Button>
        )}
      </div>
    </div>
  );
}

export default EditDocumentForm;
