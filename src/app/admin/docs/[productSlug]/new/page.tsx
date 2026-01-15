/**
 * Admin 새 문서 생성 페이지
 *
 * 새 문서를 생성하는 폼 페이지
 * - 제목 입력
 * - slug 자동 생성
 * - 부모 문서 선택 (선택)
 * - DocumentEditor로 내용 작성
 *
 * @see PRD F-001 문서 생성
 */
"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, Save, Globe, Upload, FileUp } from "lucide-react";
import { DocumentEditor } from "@/components/editor/document-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";

/**
 * 제품 데이터 타입
 */
interface ProductData {
  id: string;
  name: string;
  slug: string;
}

/**
 * 문서 데이터 타입 (부모 선택용)
 */
interface ParentDocument {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
  parentId: string | null;
  section: string | null;
  sectionOrder: number;
}

/**
 * 계층적 부모 옵션 생성
 *
 * @param documents - 플랫 문서 목록
 * @param parentId - 부모 ID
 * @param depth - 현재 깊이
 * @returns JSX 옵션 목록
 */
function buildParentOptions(
  documents: ParentDocument[],
  parentId: string | null = null,
  depth: number = 0
): React.ReactNode[] {
  const children = documents.filter((doc) => doc.parentId === parentId);
  const options: React.ReactNode[] = [];

  for (const doc of children) {
    const indent = "─".repeat(depth) + (depth > 0 ? " " : "");
    options.push(
      <option key={doc.id} value={doc.id}>
        {indent}
        {doc.title}
      </option>
    );
    // 재귀적으로 자식 문서 추가
    options.push(...buildParentOptions(documents, doc.id, depth + 1));
  }

  return options;
}

/**
 * Admin 새 문서 생성 페이지 컴포넌트
 */
export default function AdminNewDocumentPage() {
  const params = useParams<{ productSlug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [product, setProduct] = useState<ProductData | null>(null);
  const [parentDocuments, setParentDocuments] = useState<ParentDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // URL 쿼리 파라미터에서 섹션 정보 추출
  const initialSection = searchParams.get("section") || "";
  const initialSectionOrder = parseInt(searchParams.get("sectionOrder") || "0");

  // 폼 상태
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [content, setContent] = useState("");
  const [isFolder, setIsFolder] = useState(false);
  const [section, setSection] = useState(initialSection);
  const [sectionOrder, setSectionOrder] = useState(initialSectionOrder);

  /**
   * 제품 및 부모 문서 목록 조회
   */
  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(
          `/api/admin/products/${params.productSlug}/documents`
        );

        if (!response.ok) {
          if (response.status === 404) {
            setError("제품을 찾을 수 없습니다.");
          } else {
            setError("데이터를 불러오는데 실패했습니다.");
          }
          return;
        }

        const data = await response.json();
        setProduct(data.product);
        // 폴더만 부모로 선택 가능하도록 필터링 (또는 모든 문서)
        setParentDocuments(data.documents || []);
      } catch {
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    }

    if (params.productSlug) {
      fetchData();
    }
  }, [params.productSlug]);

  /**
   * 기존 섹션 목록 계산
   */
  const existingSections = React.useMemo(() => {
    const sectionMap = new Map<string, number>();
    for (const doc of parentDocuments) {
      if (doc.section && !doc.parentId) {
        if (!sectionMap.has(doc.section)) {
          sectionMap.set(doc.section, doc.sectionOrder);
        }
      }
    }
    return Array.from(sectionMap.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([name, order]) => ({ name, order }));
  }, [parentDocuments]);

  /**
   * 섹션 선택 핸들러
   */
  const handleSectionSelect = (selectedSection: string) => {
    setSection(selectedSection);
    // 기존 섹션 선택 시 해당 섹션의 order 자동 설정
    const found = existingSections.find((s) => s.name === selectedSection);
    if (found) {
      setSectionOrder(found.order);
    }
  };

  /**
   * 제목 변경 시 slug 자동 생성
   */
  const handleTitleChange = (value: string) => {
    setTitle(value);
    // 한글을 영문으로 변환하지 않고 그대로 slug로 사용 (간단화)
    const generatedSlug = value
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9가-힣-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    setSlug(generatedSlug);
  };

  /**
   * 콘텐츠 저장 핸들러 (에디터용)
   */
  const handleContentSave = useCallback((newContent: string) => {
    setContent(newContent);
  }, []);

  /**
   * 마크다운 파일 업로드 핸들러
   */
  const handleMarkdownUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // .md 파일인지 확인
      if (!file.name.endsWith(".md") && !file.name.endsWith(".markdown")) {
        alert("마크다운 파일(.md, .markdown)만 업로드할 수 있습니다.");
        return;
      }

      try {
        const text = await file.text();

        // 파일 이름에서 제목 추출 (확장자 제거)
        const fileName = file.name.replace(/\.(md|markdown)$/, "");

        // 제목이 비어있으면 파일 이름을 제목으로 설정
        if (!title.trim()) {
          setTitle(fileName);
          // slug도 자동 생성
          const generatedSlug = fileName
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9가-힣-]/g, "")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");
          setSlug(generatedSlug);
        }

        // 마크다운 내용을 콘텐츠로 설정
        setContent(text);

        alert("마크다운 파일이 업로드되었습니다.");
      } catch (err) {
        console.error("파일 읽기 실패:", err);
        alert("파일을 읽는 데 실패했습니다.");
      }

      // 같은 파일을 다시 업로드할 수 있도록 초기화
      e.target.value = "";
    },
    [title]
  );

  /**
   * 문서 생성 제출
   *
   * @param publish - true면 공개, false면 임시저장
   */
  const handleSubmit = async (publish: boolean = false) => {
    if (!title.trim()) {
      alert("제목을 입력해주세요.");
      return;
    }

    // slug가 비어있으면 제목에서 자동 생성
    const finalSlug = slug.trim() || generateSlug(title);

    setIsSaving(true);

    try {
      const response = await fetch("/api/admin/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content: isFolder ? "" : content,
          productId: product?.id,
          parentId: parentId || null,
          isPublished: publish,
          isFolder,
          // 루트 문서일 때만 섹션 정보 포함
          section: !parentId && section.trim() ? section.trim() : null,
          sectionOrder: !parentId ? sectionOrder : 0,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "문서 생성에 실패했습니다.");
      }

      // 문서 목록 페이지로 이동 (생성된 문서는 목록에서 선택)
      router.push(`/admin/docs/${params.productSlug}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "문서 생성에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * 제목에서 slug 생성
   */
  const generateSlug = (text: string): string => {
    return text
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9가-힣-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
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

  // 제품이 없는 경우
  if (!product) {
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
                  {product.name}
                </Link>
              </nav>
              <h1 className="text-xl font-semibold">새 문서 작성</h1>
            </div>
          </div>

          {/* 마크다운 업로드 및 저장 버튼들 */}
          <div className="flex items-center gap-2">
            {/* 마크다운 파일 업로드 */}
            {!isFolder && (
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".md,.markdown"
                  onChange={handleMarkdownUpload}
                  className="hidden"
                />
                <Button variant="outline" asChild>
                  <span>
                    <FileUp className="h-4 w-4 mr-2" />
                    MD 업로드
                  </span>
                </Button>
              </label>
            )}
            <Button
              variant="outline"
              onClick={() => handleSubmit(false)}
              disabled={isSaving}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "저장 중..." : "임시저장"}
            </Button>
            <Button onClick={() => handleSubmit(true)} disabled={isSaving}>
              <Globe className="h-4 w-4 mr-2" />
              {isSaving ? "저장 중..." : "공개"}
            </Button>
          </div>
        </div>
      </header>

      {/* 폼 */}
      <main className="p-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* 제목 입력 + 폴더 체크박스 */}
          <div className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="title">제목 *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="문서 제목을 입력하세요"
                required
              />
            </div>
          </div>

          {/* 부모 문서 선택 */}
          <div className="space-y-2">
            <Label htmlFor="parent">부모 문서 (선택)</Label>
            <select
              id="parent"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background"
            >
              <option value="">최상위 (루트)</option>
              {buildParentOptions(parentDocuments)}
            </select>
          </div>

          {/* 섹션 설정 (루트 문서일 때만) */}
          {!parentId && (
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

          {/* 에디터 (폴더가 아닐 때만 표시) */}
          {!isFolder && (
            <div className="space-y-2">
              <Label>내용</Label>
              <DocumentEditor
                documentId="new"
                initialContent={content}
                onSave={handleContentSave}
                autoSaveInterval={0} // 새 문서는 자동 저장 비활성화
                showSaveButton={false} // 저장 버튼은 헤더에서 관리
              />
            </div>
          )}

          {/* 폴더 안내 메시지 */}
          {isFolder && (
            <div className="p-8 border border-dashed border-border rounded-lg text-center text-muted-foreground">
              <p>폴더는 문서를 그룹화하는 용도로 사용됩니다.</p>
              <p className="text-sm mt-2">하위 문서를 만들 때 이 폴더를 부모로 선택할 수 있습니다.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
