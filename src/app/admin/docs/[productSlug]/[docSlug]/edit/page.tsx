/**
 * Admin 문서 편집 페이지
 *
 * 문서 콘텐츠 편집 기능
 * - DocumentEditor (WYSIWYG 편집기)
 * - 저장/자동 저장
 * - 버전 관리 연동
 *
 * @see PRD F-003 문서 수정
 */
"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { ArrowLeft, Save, Globe } from "lucide-react";
import { DocumentEditor } from "@/components/editor/document-editor";
import { Button } from "@/components/ui/button";
import Link from "next/link";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * 문서 데이터 타입
 */
interface DocumentData {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: "published" | "draft";
  parentId: string | null;
  section: string | null;
  sectionOrder: number;
  product: {
    id: string;
    name: string;
    slug: string;
  };
}

/**
 * 섹션 정보 타입
 */
interface SectionInfo {
  name: string;
  order: number;
}

/**
 * 부모문서 선택용 문서 타입
 */
interface ParentDocOption {
  id: string;
  title: string;
  parentId: string | null;
  depth: number;
}

/**
 * Admin 문서 편집 페이지 컴포넌트
 *
 * docSlug는 URL 인코딩되어 전달됨 (예: installation%2Frequirements)
 */
export default function AdminDocumentEditPage() {
  const params = useParams<{ productSlug: string; docSlug: string }>();
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [isSaving, setIsSaving] = useState(false);

  // 섹션 관련 상태
  const [section, setSection] = useState("");
  const [sectionOrder, setSectionOrder] = useState(0);
  const [existingSections, setExistingSections] = useState<SectionInfo[]>([]);

  // 부모문서 관련 상태
  const [parentId, setParentId] = useState<string | null>(null);
  const [parentOptions, setParentOptions] = useState<ParentDocOption[]>([]);

  // 에디터 콘텐츠를 추적하기 위한 ref
  const contentRef = useRef<string>("");

  // URL 인코딩된 slug를 디코딩 (installation%2Frequirements → installation/requirements)
  const docSlug = decodeURIComponent(params.docSlug || "");

  /**
   * 문서 데이터 및 기존 섹션 목록 조회
   */
  useEffect(() => {
    async function fetchData() {
      try {
        // 문서 데이터와 제품의 모든 문서 목록 동시 조회
        const [docResponse, docsResponse] = await Promise.all([
          fetch(`/api/admin/documents?productSlug=${params.productSlug}&docSlug=${docSlug}`),
          fetch(`/api/admin/products/${params.productSlug}/documents`),
        ]);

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

        // 현재 문서의 섹션 정보 설정
        if (docData.document.section) {
          setSection(docData.document.section);
          setSectionOrder(docData.document.sectionOrder || 0);
        }

        // 현재 문서의 부모문서 설정
        setParentId(docData.document.parentId);

        // 기존 섹션 목록 및 부모문서 옵션 추출
        if (docsResponse.ok) {
          const docsData = await docsResponse.json();
          const allDocs = docsData.documents || [];
          const currentDocId = docData.document.id;

          // 섹션 목록 추출
          const sectionMap = new Map<string, number>();
          for (const doc of allDocs) {
            if (doc.section && !doc.parentId) {
              if (!sectionMap.has(doc.section)) {
                sectionMap.set(doc.section, doc.sectionOrder || 0);
              }
            }
          }
          const sections = Array.from(sectionMap.entries())
            .sort((a, b) => a[1] - b[1])
            .map(([name, order]) => ({ name, order }));
          setExistingSections(sections);

          // 부모문서 옵션 구성 (자기 자신과 자식 문서는 제외)
          const getDescendantIds = (docId: string): string[] => {
            const children = allDocs.filter((d: ParentDocOption) => d.parentId === docId);
            let ids = children.map((c: ParentDocOption) => c.id);
            for (const child of children) {
              ids = ids.concat(getDescendantIds(child.id));
            }
            return ids;
          };
          const excludeIds = new Set([currentDocId, ...getDescendantIds(currentDocId)]);

          // 계층적 부모문서 목록 구성 (depth 포함)
          const buildOptions = (
            docs: ParentDocOption[],
            pId: string | null,
            depth: number
          ): ParentDocOption[] => {
            const children = docs
              .filter((d) => d.parentId === pId && !excludeIds.has(d.id))
              .sort((a, b) => (a.title || "").localeCompare(b.title || ""));
            let result: ParentDocOption[] = [];
            for (const child of children) {
              result.push({ ...child, depth });
              result = result.concat(buildOptions(docs, child.id, depth + 1));
            }
            return result;
          };
          const options = buildOptions(allDocs, null, 0);
          setParentOptions(options);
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
   * 에디터 콘텐츠 변경 시 ref 업데이트
   */
  const handleContentChange = useCallback((content: string) => {
    contentRef.current = content;
  }, []);

  /**
   * 섹션 선택 핸들러
   */
  const handleSectionSelect = (selectedSection: string) => {
    setSection(selectedSection);
    const found = existingSections.find((s) => s.name === selectedSection);
    if (found) {
      setSectionOrder(found.order);
    }
  };

  /**
   * 자동 저장 핸들러 (콘텐츠만)
   */
  const handleAutoSave = useCallback(
    async (content: string) => {
      if (!document) return;

      contentRef.current = content;
      setSaveStatus("saving");

      try {
        const response = await fetch(`/api/admin/documents/${document.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content }),
        });

        if (!response.ok) {
          setSaveStatus("error");
          return;
        }

        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [document]
  );

  /**
   * 임시저장 핸들러 (draft 상태로 저장)
   */
  const handleSaveDraft = async () => {
    if (!document) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: contentRef.current || document.content,
          isPublished: false,
          parentId,
          // 루트 문서일 때만 섹션 정보 포함 (parentId가 null인 경우)
          ...(parentId === null && {
            section: section.trim() || null,
            sectionOrder,
          }),
        }),
      });

      if (response.ok) {
        setDocument((prev) => prev ? { ...prev, status: "draft" } : null);
        setSaveStatus("saved");
      } else {
        setSaveStatus("error");
      }
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * 공개 핸들러 (published 상태로 저장)
   */
  const handlePublish = async () => {
    if (!document) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/documents/${document.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: contentRef.current || document.content,
          isPublished: true,
          parentId,
          // 루트 문서일 때만 섹션 정보 포함 (parentId가 null인 경우)
          ...(parentId === null && {
            section: section.trim() || null,
            sectionOrder,
          }),
        }),
      });

      if (response.ok) {
        setDocument((prev) => prev ? { ...prev, status: "published" } : null);
        setSaveStatus("saved");
      } else {
        setSaveStatus("error");
      }
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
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
        <Link
          href="/admin"
          className="text-primary hover:underline"
        >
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
              <h1 className="text-xl font-semibold">문서 편집</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 저장 상태 표시 */}
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              {saveStatus === "saving" && (
                <>
                  <Save className="h-4 w-4 animate-pulse" />
                  저장 중...
                </>
              )}
              {saveStatus === "saved" && (
                <>
                  <Save className="h-4 w-4 text-green-500" />
                  저장됨
                </>
              )}
              {saveStatus === "error" && (
                <span className="text-destructive flex items-center gap-2">
                  <Save className="h-4 w-4" />
                  저장 실패
                </span>
              )}
            </span>

            {/* 현재 상태 표시 */}
            <span className={`text-xs px-2 py-1 rounded ${
              document.status === "published"
                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
            }`}>
              {document.status === "published" ? "게시됨" : "임시저장"}
            </span>

            {/* 임시저장 버튼 */}
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              disabled={isSaving}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "저장 중..." : "임시저장"}
            </Button>

            {/* 공개 버튼 */}
            <Button onClick={handlePublish} disabled={isSaving}>
              <Globe className="h-4 w-4 mr-2" />
              {isSaving ? "저장 중..." : "공개"}
            </Button>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="p-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* 부모문서 설정 */}
          <div className="p-4 border border-border rounded-lg bg-muted/30 space-y-4">
            <div className="text-sm font-medium text-muted-foreground">
              부모 문서 설정
            </div>
            <div className="space-y-2">
              <Label htmlFor="parentId">부모 문서</Label>
              <select
                id="parentId"
                value={parentId || ""}
                onChange={(e) => {
                  const newParentId = e.target.value || null;
                  setParentId(newParentId);
                  // 부모문서가 설정되면 섹션 정보 초기화
                  if (newParentId !== null) {
                    setSection("");
                    setSectionOrder(0);
                  }
                }}
                className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">없음 (루트 문서)</option>
                {parentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {"─".repeat(opt.depth)} {opt.title}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                부모 문서를 선택하면 해당 문서의 하위 문서로 표시됩니다
              </p>
            </div>
          </div>

          {/* 섹션 설정 (루트 문서일 때만) */}
          {parentId === null && (
            <div className="p-4 border border-border rounded-lg bg-muted/30 space-y-4">
              <div className="text-sm font-medium text-muted-foreground">
                섹션 설정 (사이드바 그룹핑용)
              </div>
              <div className="space-y-4">
                {/* 기존 섹션 선택 */}
                {existingSections.length > 0 && (
                  <div className="space-y-2">
                    <Label>기존 섹션에서 선택</Label>
                    <div className="flex flex-wrap gap-2">
                      {existingSections.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => handleSectionSelect(s.name)}
                          className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                            section === s.name
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background border-border hover:bg-muted"
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                      {section && (
                        <button
                          type="button"
                          onClick={() => {
                            setSection("");
                            setSectionOrder(0);
                          }}
                          className="px-3 py-1.5 text-sm rounded-md border border-border bg-background hover:bg-muted text-muted-foreground"
                        >
                          선택 해제
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* 새 섹션 직접 입력 */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="section">
                      {existingSections.length > 0 ? "또는 새 섹션 입력" : "섹션 이름"}
                    </Label>
                    <Input
                      id="section"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      placeholder="예: GETTING STARTED, API REFERENCE"
                    />
                    <p className="text-xs text-muted-foreground">
                      사이드바에서 문서를 그룹핑하는 라벨
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sectionOrder">섹션 순서</Label>
                    <Input
                      id="sectionOrder"
                      type="number"
                      min={0}
                      value={sectionOrder}
                      onChange={(e) => setSectionOrder(parseInt(e.target.value) || 0)}
                      placeholder="0"
                    />
                    <p className="text-xs text-muted-foreground">
                      낮은 숫자가 먼저 표시됨
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 에디터 */}
          <DocumentEditor
            documentId={document.id}
            initialContent={document.content}
            onSave={handleAutoSave}
            onChange={handleContentChange}
            showSaveButton={false}
          />
        </div>
      </main>
    </div>
  );
}
