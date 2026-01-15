/**
 * Admin 문서 뷰어 페이지
 *
 * 문서 내용 열람 및 편집 진입점
 * - 문서 내용 렌더링
 * - [수정] [삭제] 버튼
 * - 마지막 수정 일시/수정자
 *
 * @see PRD 화면 2: Admin 문서 뷰어
 */
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { marked } from "marked";
import { Pencil, Trash2, ArrowLeft, ExternalLink, History } from "lucide-react";
import { DocumentViewer } from "@/components/viewer/document-viewer";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Link from "next/link";

/**
 * 문서 데이터 타입
 */
interface DocumentData {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: string;
  updatedAt: string;
  updater?: {
    name: string | null;
  };
  product: {
    name: string;
    slug: string;
  };
}

/**
 * 마크다운을 HTML로 변환
 */
async function markdownToHtml(markdown: string): Promise<string> {
  marked.setOptions({
    gfm: true,
    breaks: true,
  });

  const renderer = new marked.Renderer();
  renderer.heading = ({ text, depth }) => {
    const id = text.replace(/\s+/g, "-");
    return `<h${depth} id="${id}">${text}</h${depth}>`;
  };

  renderer.code = ({ text, lang }) => {
    if (lang === "mermaid") {
      return `<div data-type="mermaid"><pre class="language-mermaid">${text}</pre></div>`;
    }
    const escapedCode = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<pre><code class="language-${lang || "plaintext"}">${escapedCode}</code></pre>`;
  };

  return await marked(markdown, { renderer });
}

/**
 * Admin 문서 뷰어 페이지 컴포넌트
 *
 * docSlug는 URL 인코딩되어 전달됨 (예: installation%2Frequirements)
 */
export default function AdminDocumentViewerPage() {
  const params = useParams<{ productSlug: string; docSlug: string }>();
  const router = useRouter();
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // URL 인코딩된 slug를 디코딩 (installation%2Frequirements → installation/requirements)
  const docSlug = decodeURIComponent(params.docSlug || "");

  /**
   * 문서 데이터 조회
   */
  useEffect(() => {
    async function fetchDocument() {
      try {
        const response = await fetch(
          `/api/admin/documents?productSlug=${params.productSlug}&docSlug=${docSlug}`
        );

        if (!response.ok) {
          if (response.status === 404) {
            setError("문서를 찾을 수 없습니다.");
          } else {
            setError("문서를 불러오는데 실패했습니다.");
          }
          return;
        }

        const data = await response.json();
        setDocument(data.document);

        // HTML 변환
        const html = await markdownToHtml(data.document.content);
        setHtmlContent(html);
      } catch {
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    }

    if (params.productSlug && docSlug) {
      fetchDocument();
    }
  }, [params.productSlug, docSlug]);

  /**
   * 문서 삭제 핸들러
   */
  const handleDelete = async () => {
    if (!document) return;

    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setError("문서 삭제에 실패했습니다.");
        return;
      }

      // 삭제 성공 시 목록 페이지로 이동
      router.push(`/admin/docs/${params.productSlug}`);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setIsDeleting(false);
      setIsDeleteOpen(false);
    }
  };

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-destructive">{error}</p>
        <Link href="/admin" className="text-primary hover:underline">
          관리자 대시보드로 돌아가기
        </Link>
      </div>
    );
  }

  // 문서가 없는 경우
  if (!document) {
    return null;
  }

  return (
    <div className="min-h-screen">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-background border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* 뒤로가기 버튼 */}
            <Link
              href={`/admin/docs/${params.productSlug}`}
              className="p-2 hover:bg-muted rounded-md transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <div>
              <nav className="text-sm text-muted-foreground mb-1">
                <Link href="/admin" className="hover:text-foreground">
                  관리자
                </Link>
                {" / "}
                <Link
                  href={`/admin/docs/${params.productSlug}`}
                  className="hover:text-foreground"
                >
                  {document.product.name}
                </Link>
              </nav>
              <h1 className="text-xl font-semibold">{document.title}</h1>
            </div>
          </div>

          {/* 액션 버튼 */}
          <div className="flex items-center gap-2">
            {/* 버전 이력 */}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/docs/${params.productSlug}/${encodeURIComponent(docSlug)}/versions`}>
                <History className="h-4 w-4 mr-2" />
                버전 이력
              </Link>
            </Button>

            {/* 공개 문서 보기 */}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/${document.slug}`} target="_blank">
                <ExternalLink className="h-4 w-4 mr-2" />
                공개 문서
              </Link>
            </Button>

            {/* 수정 버튼 */}
            <Button size="sm" asChild>
              <Link href={`/admin/docs/${params.productSlug}/${encodeURIComponent(docSlug)}/edit`}>
                <Pencil className="h-4 w-4 mr-2" />
                수정
              </Link>
            </Button>

            {/* 삭제 버튼 */}
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setIsDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              삭제
            </Button>
          </div>
        </div>
      </header>

      {/* 문서 내용 */}
      <main className="p-6">
        <div className="mx-auto max-w-4xl">
          {/* 메타 정보 */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6 pb-4 border-b">
            <span>
              상태:{" "}
              <span
                className={
                  document.status === "published"
                    ? "text-green-500 font-medium"
                    : "text-yellow-500 font-medium"
                }
              >
                {document.status === "published" ? "게시됨" : "임시저장"}
              </span>
            </span>
            <span>|</span>
            <span>
              최종 수정: {new Date(document.updatedAt).toLocaleString("ko-KR")}
            </span>
          </div>

          {/* 문서 본문 */}
          <DocumentViewer content={htmlContent} />
        </div>
      </main>

      {/* 삭제 확인 다이얼로그 */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>문서 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{document.title}&quot; 문서를 삭제하시겠습니까?
              <br />
              이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "삭제 중..." : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
