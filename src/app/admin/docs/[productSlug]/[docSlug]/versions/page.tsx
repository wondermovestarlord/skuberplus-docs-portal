/**
 * Admin 버전 이력 페이지
 *
 * 문서의 버전 히스토리 조회 및 롤백
 * - 버전 목록 표시
 * - 버전별 내용 미리보기
 * - 롤백 기능
 *
 * @see PRD F-006 버전 히스토리
 */
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, Eye, Clock, User } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DocumentViewer } from "@/components/viewer/document-viewer";
import Link from "next/link";
import { marked } from "marked";

/**
 * 문서 데이터 타입
 */
interface DocumentData {
  id: string;
  title: string;
  slug: string;
  product: {
    name: string;
    slug: string;
  };
}

/**
 * 버전 데이터 타입
 */
interface VersionData {
  id: string;
  content: string;
  createdAt: string;
  updater?: {
    name: string | null;
    email: string;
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
 * Admin 버전 이력 페이지 컴포넌트
 *
 * docSlug는 URL 인코딩되어 전달됨 (예: installation%2Frequirements)
 */
export default function AdminVersionsPage() {
  const params = useParams<{ productSlug: string; docSlug: string }>();
  const router = useRouter();

  // URL 인코딩된 slug를 디코딩 (installation%2Frequirements → installation/requirements)
  const docSlug = decodeURIComponent(params.docSlug || "");

  const [document, setDocument] = useState<DocumentData | null>(null);
  const [versions, setVersions] = useState<VersionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 롤백 다이얼로그 상태
  const [rollbackVersion, setRollbackVersion] = useState<VersionData | null>(null);
  const [isRollingBack, setIsRollingBack] = useState(false);

  // 미리보기 다이얼로그 상태
  const [previewVersion, setPreviewVersion] = useState<VersionData | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>("");

  /**
   * 문서 및 버전 데이터 조회
   */
  useEffect(() => {
    async function fetchData() {
      try {
        // 문서 정보 조회
        const docResponse = await fetch(
          `/api/admin/documents?productSlug=${params.productSlug}&docSlug=${docSlug}`
        );

        if (!docResponse.ok) {
          if (docResponse.status === 404) {
            setError("문서를 찾을 수 없습니다.");
          } else {
            setError("문서를 불러오는데 실패했습니다.");
          }
          return;
        }

        const docData = await docResponse.json();
        setDocument(docData.document);

        // 버전 목록 조회
        const versionsResponse = await fetch(
          `/api/admin/documents/${docData.document.id}/versions`
        );

        if (versionsResponse.ok) {
          const versionsData = await versionsResponse.json();
          setVersions(versionsData.versions || []);
        }
      } catch {
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    }

    if (params.productSlug && docSlug) {
      fetchData();
    }
  }, [params.productSlug, docSlug]);

  /**
   * 버전 미리보기
   */
  const handlePreview = async (version: VersionData) => {
    setPreviewVersion(version);
    const html = await markdownToHtml(version.content);
    setPreviewHtml(html);
  };

  /**
   * 롤백 실행
   */
  const handleRollback = async () => {
    if (!rollbackVersion || !document) return;

    setIsRollingBack(true);

    try {
      const response = await fetch(
        `/api/admin/documents/${document.id}/versions/rollback`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ versionId: rollbackVersion.id }),
        }
      );

      if (!response.ok) {
        throw new Error("롤백에 실패했습니다.");
      }

      // 문서 목록 페이지로 이동
      router.push(`/admin/docs/${params.productSlug}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "롤백에 실패했습니다.");
    } finally {
      setIsRollingBack(false);
      setRollbackVersion(null);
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
                {" / "}
                <span className="text-foreground">
                  {document.title}
                </span>
              </nav>
              <h1 className="text-xl font-semibold">버전 이력</h1>
            </div>
          </div>
        </div>
      </header>

      {/* 버전 목록 */}
      <main className="p-6">
        <div className="mx-auto max-w-4xl">
          {versions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
              버전 이력이 없습니다.
            </div>
          ) : (
            <div className="space-y-4">
              {versions.map((version, index) => (
                <div
                  key={version.id}
                  className="border border-border rounded-lg p-4 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* 버전 번호 */}
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted text-sm font-medium">
                        v{versions.length - index}
                      </div>

                      <div>
                        {/* 생성 시간 */}
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>
                            {new Date(version.createdAt).toLocaleString("ko-KR")}
                          </span>
                          {index === 0 && (
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                              현재
                            </span>
                          )}
                        </div>

                        {/* 작성자 */}
                        {version.updater && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <User className="h-4 w-4" />
                            <span>
                              {version.updater.name || version.updater.email}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 액션 버튼 */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(version)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        미리보기
                      </Button>
                      {index !== 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setRollbackVersion(version)}
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          롤백
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* 내용 미리보기 (첫 200자) */}
                  <div className="mt-3 text-sm text-muted-foreground line-clamp-2 pl-14">
                    {version.content.substring(0, 200)}
                    {version.content.length > 200 && "..."}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* 롤백 확인 다이얼로그 */}
      <AlertDialog
        open={!!rollbackVersion}
        onOpenChange={() => setRollbackVersion(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>버전 롤백</AlertDialogTitle>
            <AlertDialogDescription>
              선택한 버전으로 문서를 롤백하시겠습니까?
              <br />
              현재 내용은 새 버전으로 저장됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleRollback} disabled={isRollingBack}>
              {isRollingBack ? "롤백 중..." : "롤백"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 미리보기 다이얼로그 */}
      <Dialog
        open={!!previewVersion}
        onOpenChange={() => setPreviewVersion(null)}
      >
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              버전 미리보기 -{" "}
              {previewVersion &&
                new Date(previewVersion.createdAt).toLocaleString("ko-KR")}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <DocumentViewer content={previewHtml} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
