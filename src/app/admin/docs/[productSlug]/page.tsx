/**
 * Admin 제품별 문서 목록 페이지
 *
 * 특정 제품의 문서 관리 페이지
 * - 좌측: 문서 트리 (Confluence 스타일)
 * - 우측: 선택된 문서 미리보기
 * - 드래그앤드롭 지원
 */
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { marked } from "marked";
import {
  FileText,
  Plus,
  ChevronRight,
  ChevronDown,
  GripVertical,
  Pencil,
  ExternalLink,
  LayoutGrid,
  X,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

/**
 * 제품 데이터 타입
 */
interface ProductData {
  id: string;
  name: string;
  slug: string;
  description: string;
}

/**
 * 문서 데이터 타입
 */
interface DocumentData {
  id: string;
  title: string;
  slug: string;
  content?: string;
  status: string;
  order: number;
  parentId: string | null;
  isFolder: boolean;
  section: string | null;
  sectionOrder: number;
  updatedAt: string;
}

/**
 * Admin 제품별 문서 목록 페이지 컴포넌트
 */
export default function AdminProductDocsPage() {
  const params = useParams<{ productSlug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<ProductData | null>(null);
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentData | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 드래그앤드롭 상태
  const [draggedDoc, setDraggedDoc] = useState<DocumentData | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState<"before" | "after" | "inside" | null>(null);
  const dragRef = useRef<{ parentId: string | null; order: number } | null>(null);

  // 섹션 추가 다이얼로그 상태
  const [showSectionDialog, setShowSectionDialog] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");

  // 삭제 다이얼로그 상태
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DocumentData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 섹션 드래그 상태
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);

  // 빈 섹션 상태 (문서 없이 섹션만 생성된 경우)
  const [emptySections, setEmptySections] = useState<{ name: string; order: number }[]>([]);

  /**
   * 제품 및 문서 데이터 조회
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
            setError("오류가 발생했습니다.");
          }
          return;
        }

        const data = await response.json();
        setProduct(data.product);
        setDocuments(data.documents);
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
   * 문서 선택 시 미리보기 로드
   */
  const handleDocumentSelect = useCallback(
    async (doc: DocumentData) => {
      setSelectedDoc(doc);
      setIsLoadingPreview(true);

      try {
        // slug에서 docSlug 추출 (productSlug/docSlug 형태일 수 있음)
        const docSlug = doc.slug.includes("/")
          ? doc.slug.split("/").slice(1).join("/")
          : doc.slug;

        const response = await fetch(
          `/api/admin/documents?productSlug=${params.productSlug}&docSlug=${docSlug}`
        );

        if (response.ok) {
          const data = await response.json();
          const content = data.document.content || "";

          // 마크다운을 HTML로 변환
          marked.setOptions({ gfm: true, breaks: true });
          const html = await marked(content);
          setPreviewHtml(html);
        }
      } catch {
        setPreviewHtml("<p>미리보기를 불러올 수 없습니다.</p>");
      } finally {
        setIsLoadingPreview(false);
      }
    },
    [params.productSlug]
  );

  /**
   * 문서 편집 페이지로 이동
   *
   * 중첩 slug(예: installation/requirements)를 URL 인코딩하여
   * [docSlug] 라우트에서 올바르게 처리되도록 함
   */
  const handleEditDocument = () => {
    if (selectedDoc) {
      const docSlug = selectedDoc.slug.includes("/")
        ? selectedDoc.slug.split("/").slice(1).join("/")
        : selectedDoc.slug;
      // URL 인코딩으로 중첩 slug 처리 (installation/requirements → installation%2Frequirements)
      router.push(`/admin/docs/${params.productSlug}/${encodeURIComponent(docSlug)}/edit`);
    }
  };

  /**
   * 새 문서 추가 핸들러
   */
  const handleNewDocument = () => {
    router.push(`/admin/docs/${params.productSlug}/new`);
  };

  /**
   * 문서 삭제 확인 다이얼로그 열기
   */
  const handleDeleteClick = (e: React.MouseEvent, doc: DocumentData) => {
    e.stopPropagation();
    setDocToDelete(doc);
    setShowDeleteDialog(true);
  };

  /**
   * 문서 삭제 실행
   */
  const handleDeleteConfirm = async () => {
    if (!docToDelete) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admin/documents/${docToDelete.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "삭제에 실패했습니다.");
      }

      // 선택된 문서가 삭제된 문서라면 선택 해제
      if (selectedDoc?.id === docToDelete.id) {
        setSelectedDoc(null);
        setPreviewHtml("");
      }

      // 문서 목록 새로고침
      await refreshDocuments();
      setShowDeleteDialog(false);
      setDocToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * 데이터 새로고침
   */
  const refreshDocuments = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/admin/products/${params.productSlug}/documents`
      );
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents);
      }
    } catch {
      // 조용히 실패
    }
  }, [params.productSlug]);

  /**
   * 기존 섹션 목록 계산
   */
  const existingSections = useCallback(() => {
    const sectionSet = new Set<string>();
    for (const doc of documents) {
      if (doc.section && !doc.parentId) {
        sectionSet.add(doc.section);
      }
    }
    return Array.from(sectionSet).sort();
  }, [documents]);

  /**
   * 새 섹션 추가 핸들러
   *
   * 섹션 이름만 등록하고 새 문서 화면은 열지 않음
   * 빈 섹션이라도 UI에 표시됨
   */
  const handleAddSection = async () => {
    if (!newSectionName.trim()) return;

    const sectionName = newSectionName.trim().toUpperCase();

    // 이미 존재하는 섹션인지 확인
    if (existingSections().includes(sectionName)) {
      setShowSectionDialog(false);
      setNewSectionName("");
      return;
    }

    // 섹션 목록에 추가 (로컬 상태)
    // 섹션은 문서의 속성이므로 빈 섹션을 표시하려면 별도 상태 필요
    const maxOrder = documents
      .filter((d) => !d.parentId)
      .reduce((max, d) => Math.max(max, d.sectionOrder), -1);

    // 빈 섹션 추가를 위한 상태 (emptySections)
    setEmptySections((prev) => [...prev, { name: sectionName, order: maxOrder + 1 }]);

    setShowSectionDialog(false);
    setNewSectionName("");
  };

  /**
   * 섹션 드래그 오버 핸들러
   */
  const handleSectionDragOver = useCallback(
    (e: React.DragEvent, sectionName: string) => {
      e.preventDefault();
      e.stopPropagation();

      if (!draggedDoc) return;
      // 같은 섹션이면 무시
      if (draggedDoc.section === sectionName) return;
      // 이미 해당 섹션 위에 있으면 상태 유지
      setDragOverSection(sectionName);
    },
    [draggedDoc]
  );

  /**
   * 섹션에 드롭 핸들러 - 문서의 섹션 변경
   */
  const handleSectionDrop = useCallback(
    async (e: React.DragEvent, sectionName: string, sectionOrder: number) => {
      e.preventDefault();
      e.stopPropagation();

      if (!draggedDoc) {
        setDragOverSection(null);
        return;
      }

      // 같은 섹션이면 무시
      if (draggedDoc.section === sectionName) {
        setDraggedDoc(null);
        setDragOverSection(null);
        return;
      }

      try {
        // 문서의 섹션 변경 API 호출
        const response = await fetch(
          `/api/admin/documents/${draggedDoc.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              section: sectionName,
              sectionOrder: sectionOrder,
              parentId: null, // 섹션 이동 시 루트로
            }),
          }
        );

        if (response.ok) {
          await refreshDocuments();
        } else {
          const data = await response.json();
          console.error("섹션 이동 실패:", data.error || "문서 이동에 실패했습니다.");
        }
      } catch (err) {
        console.error("네트워크 오류:", err);
      }

      setDraggedDoc(null);
      setDragOverSection(null);
      setDragOverId(null);
      setDragPosition(null);
      dragRef.current = null;
    },
    [draggedDoc, refreshDocuments]
  );

  /**
   * 드래그 시작 핸들러
   */
  const handleDragStart = useCallback((e: React.DragEvent, doc: DocumentData) => {
    e.dataTransfer.effectAllowed = "move";
    setDraggedDoc(doc);
  }, []);

  /**
   * 드래그 오버 핸들러 - 드롭 위치 계산
   *
   * 모든 문서에 대해 "inside" 드롭을 허용하여 자식 문서로 추가 가능
   */
  const handleDragOver = useCallback(
    (e: React.DragEvent, doc: DocumentData) => {
      e.preventDefault();
      e.stopPropagation();

      if (!draggedDoc || draggedDoc.id === doc.id) return;

      // 자기 자신의 자식으로 이동하려는 경우 방지
      const isDescendant = (parentId: string | null, targetId: string): boolean => {
        if (!parentId) return false;
        if (parentId === targetId) return true;
        const parent = documents.find((d) => d.id === parentId);
        return parent ? isDescendant(parent.parentId, targetId) : false;
      };
      if (isDescendant(doc.id, draggedDoc.id)) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const height = rect.height;

      // 3등분: 상단 1/3 = before, 중앙 1/3 = inside, 하단 1/3 = after
      let position: "before" | "after" | "inside";
      if (y < height * 0.33) {
        position = "before";
      } else if (y > height * 0.67) {
        position = "after";
      } else {
        position = "inside"; // 모든 문서에 대해 inside 허용
      }

      setDragOverId(doc.id);
      setDragPosition(position);

      // 드롭 시 사용할 새 위치 계산
      if (position === "inside") {
        dragRef.current = {
          parentId: doc.id,
          order: getChildren(doc.id).length,
        };
      } else {
        // before/after: 같은 레벨에서 순서만 변경
        const siblings = doc.parentId
          ? getChildren(doc.parentId)
          : documents.filter((d) => !d.parentId);
        const targetIndex = siblings.findIndex((s) => s.id === doc.id);
        dragRef.current = {
          parentId: doc.parentId,
          order: position === "before" ? targetIndex : targetIndex + 1,
        };
      }
    },
    [draggedDoc, documents]
  );

  /**
   * 드롭 핸들러 - 문서 이동 API 호출
   */
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!draggedDoc || !dragRef.current) {
        setDraggedDoc(null);
        setDragOverId(null);
        setDragPosition(null);
        return;
      }

      const { parentId, order } = dragRef.current;

      try {
        const response = await fetch(
          `/api/admin/documents/${draggedDoc.id}/move`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ parentId, order }),
          }
        );

        if (response.ok) {
          // 문서 목록 새로고침
          await refreshDocuments();
        } else {
          const data = await response.json();
          console.error("이동 실패:", data.error || "문서 이동에 실패했습니다.");
        }
      } catch (err) {
        console.error("네트워크 오류:", err);
      }

      setDraggedDoc(null);
      setDragOverId(null);
      setDragPosition(null);
      dragRef.current = null;
    },
    [draggedDoc, refreshDocuments]
  );

  /**
   * 드래그 종료 핸들러
   */
  const handleDragEnd = useCallback(() => {
    setDraggedDoc(null);
    setDragOverId(null);
    setDragPosition(null);
    dragRef.current = null;
  }, []);

  /**
   * 상태 배지 렌더링 - 색상 동그라미로 표시
   * 초록색 = 게시됨, 주황색 = 임시저장
   */
  const renderStatusBadge = (status: string) => {
    if (status === "published") {
      return (
        <span
          className="inline-block w-2.5 h-2.5 rounded-full bg-green-500"
          title="게시됨"
        />
      );
    }
    return (
      <span
        className="inline-block w-2.5 h-2.5 rounded-full bg-orange-500"
        title="임시저장"
      />
    );
  };

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div
          role="status"
          className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"
        />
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

  // 루트 레벨 문서 (parentId가 없는 문서)
  const rootDocuments = documents
    .filter((doc) => !doc.parentId)
    .sort((a, b) => a.order - b.order);

  // 자식 문서 찾기
  const getChildren = (parentId: string) => {
    return documents
      .filter((doc) => doc.parentId === parentId)
      .sort((a, b) => a.order - b.order);
  };

  /**
   * 섹션별로 루트 문서 그룹핑 (빈 섹션 포함)
   */
  const groupedBySection = () => {
    const sections = new Map<string, { order: number; docs: DocumentData[] }>();

    // 문서가 있는 섹션
    for (const doc of rootDocuments) {
      const sectionName = doc.section || "일반";
      if (!sections.has(sectionName)) {
        sections.set(sectionName, { order: doc.sectionOrder, docs: [] });
      }
      sections.get(sectionName)!.docs.push(doc);
    }

    // 빈 섹션 추가
    for (const emptySection of emptySections) {
      if (!sections.has(emptySection.name)) {
        sections.set(emptySection.name, { order: emptySection.order, docs: [] });
      }
    }

    // 섹션 순서대로 정렬
    return Array.from(sections.entries())
      .sort((a, b) => a[1].order - b[1].order)
      .map(([name, data]) => ({ name, order: data.order, docs: data.docs }));
  };

  const sections = groupedBySection();

  /**
   * 문서 트리 아이템 컴포넌트 (드래그앤드롭 지원)
   *
   * - 부모 문서 클릭 시 내용 표시 + 펼침/접힘
   * - 자식 문서는 ㄴ 스타일로 들여쓰기 표시
   */
  const DocumentTreeItem = ({
    doc,
    depth = 0,
  }: {
    doc: DocumentData;
    depth?: number;
  }) => {
    const children = getChildren(doc.id);
    const hasChildren = children.length > 0;
    const [isOpen, setIsOpen] = useState(true);
    const isSelected = selectedDoc?.id === doc.id;
    const isDragOver = dragOverId === doc.id;
    const isDragging = draggedDoc?.id === doc.id;
    const isChildDoc = depth > 0; // 자식 문서인지 확인

    // 드래그 위치에 따른 스타일
    const getDragStyles = () => {
      if (!isDragOver) return "";
      if (dragPosition === "before") return "border-t-2 border-primary";
      if (dragPosition === "after") return "border-b-2 border-primary";
      if (dragPosition === "inside") return "bg-primary/20";
      return "";
    };

    // 폴더(자식이 있는 경우)
    if (hasChildren) {
      return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <div
            draggable
            onDragStart={(e) => handleDragStart(e, doc)}
            onDragOver={(e) => handleDragOver(e, doc)}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
            onClick={() => handleDocumentSelect(doc)}
            className={`group flex items-center gap-1 py-1.5 px-2 rounded-md cursor-pointer transition-all ${
              isSelected
                ? "bg-primary/10 text-primary"
                : "hover:bg-muted/50"
            } ${getDragStyles()} ${isDragging ? "opacity-50" : ""}`}
            style={{ paddingLeft: `${8 + depth * 16}px` }}
          >
            <GripVertical className="h-3 w-3 text-muted-foreground/50 opacity-0 group-hover:opacity-100 cursor-grab" />
            {/* ㄴ 표시 (자식 문서일 경우) */}
            {isChildDoc && (
              <span className="text-muted-foreground/50 text-xs mr-1">ㄴ</span>
            )}
            <CollapsibleTrigger asChild>
              <button
                className="p-0.5 hover:bg-muted rounded-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(!isOpen);
                }}
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                )}
              </button>
            </CollapsibleTrigger>
            <div className="flex-1 flex items-center gap-2">
              <span className="text-sm truncate">{doc.title}</span>
            </div>
            <div className="flex items-center gap-2">
              {renderStatusBadge(doc.status)}
              <button
                className="p-1 rounded hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => handleDeleteClick(e, doc)}
                title="삭제"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </button>
            </div>
          </div>
          <CollapsibleContent>
            <div style={{ marginLeft: `${depth * 16}px` }}>
              {children.map((child) => (
                <DocumentTreeItem
                  key={child.id}
                  doc={child}
                  depth={depth + 1}
                />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      );
    }

    // 일반 문서
    return (
      <div
        draggable
        onDragStart={(e) => handleDragStart(e, doc)}
        onDragOver={(e) => handleDragOver(e, doc)}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
        className={`group flex items-center gap-1 py-1.5 px-2 rounded-md cursor-pointer transition-all ${
          isSelected ? "bg-primary/10 text-primary" : "hover:bg-muted/50"
        } ${getDragStyles()} ${isDragging ? "opacity-50" : ""}`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
        onClick={() => handleDocumentSelect(doc)}
      >
        <GripVertical className="h-3 w-3 text-muted-foreground/50 opacity-0 group-hover:opacity-100 cursor-grab" />
        {/* ㄴ 표시 (자식 문서일 경우) */}
        {isChildDoc ? (
          <span className="text-muted-foreground/50 text-xs mr-1">ㄴ</span>
        ) : (
          <div className="w-4" />
        )}
        <span className="flex-1 text-sm truncate">{doc.title}</span>
        <div className="flex items-center gap-2">
          {renderStatusBadge(doc.status)}
          <button
            className="p-1 rounded hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => handleDeleteClick(e, doc)}
            title="삭제"
          >
            <Trash2 className="h-3.5 w-3.5 text-destructive" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-background border-b border-border px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <nav className="text-sm text-muted-foreground mb-1">
              <Link href="/admin" className="hover:text-foreground">
                관리자
              </Link>
              {" / "}
              <span>{product.name}</span>
            </nav>
            <h1 className="text-xl font-semibold">{product.name}</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowSectionDialog(true)}>
              <LayoutGrid className="h-4 w-4 mr-2" />
              섹션 추가
            </Button>
            <Button onClick={handleNewDocument}>
              <Plus className="h-4 w-4 mr-2" />
              새 문서
            </Button>
          </div>
        </div>
      </header>

      {/* 섹션 추가 다이얼로그 */}
      <Dialog open={showSectionDialog} onOpenChange={setShowSectionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>새 섹션 추가</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="sectionName" className="text-sm font-medium">
                섹션 이름
              </label>
              <Input
                id="sectionName"
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                placeholder="예: GETTING STARTED, API REFERENCE"
                onKeyDown={(e) => e.key === "Enter" && handleAddSection()}
              />
              <p className="text-xs text-muted-foreground">
                새 섹션에 첫 번째 문서를 생성합니다.
              </p>
            </div>
            {existingSections().length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">기존 섹션:</p>
                <div className="flex flex-wrap gap-2">
                  {existingSections().map((section) => (
                    <span
                      key={section}
                      className="px-2 py-1 text-xs bg-muted rounded"
                    >
                      {section}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSectionDialog(false);
                setNewSectionName("");
              }}
            >
              취소
            </Button>
            <Button
              onClick={handleAddSection}
              disabled={!newSectionName.trim()}
            >
              섹션 추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>문서 삭제</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              &quot;{docToDelete?.title}&quot; 문서를 삭제하시겠습니까?
            </p>
            {docToDelete && documents.some((d) => d.parentId === docToDelete.id) && (
              <p className="text-sm text-destructive mt-2">
                ⚠️ 이 문서 아래에 하위 문서가 있습니다. 하위 문서도 함께 삭제됩니다.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setDocToDelete(null);
              }}
              disabled={isDeleting}
            >
              취소
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? "삭제 중..." : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 메인 콘텐츠 - 리사이즈 가능한 패널 */}
      <main className="flex-1 overflow-hidden">
        {documents.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            문서가 없습니다. 새 문서를 추가해보세요.
          </div>
        ) : (
          <div className="h-full flex justify-center">
            {/* 중앙 정렬 컨테이너 */}
            <div className="flex w-full max-w-6xl border-l border-r border-border">
              {/* 좌측: 문서 트리 (고정 너비 280px) */}
              <div className="w-[280px] flex-shrink-0 h-full flex flex-col border-r border-border">
                {/* 문서 목록 헤더 - 고정 */}
                <div className="bg-muted/50 px-3 py-3 text-xs font-medium text-muted-foreground border-b border-border flex-shrink-0">
                  문서 목록 ({documents.length}개)
                </div>
                {/* 문서 목록 - 스크롤 영역 */}
              <div className="flex-1 overflow-auto py-1 px-1">
                {sections.map((section) => (
                  <div key={section.name} className="mb-2">
                    {/* 섹션 라벨 (드래그앤드롭으로 섹션 이동 가능) */}
                    <div
                      onDragOver={(e) => handleSectionDragOver(e, section.name)}
                      onDragLeave={() => setDragOverSection(null)}
                      onDrop={(e) => handleSectionDrop(e, section.name, section.order)}
                      className={`px-2 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 rounded transition-colors ${
                        dragOverSection === section.name
                          ? "bg-primary/20 text-primary"
                          : ""
                      }`}
                    >
                      {section.name}
                      {dragOverSection === section.name && (
                        <span className="ml-2 text-[9px] normal-case font-normal">
                          여기로 이동
                        </span>
                      )}
                    </div>
                    {/* 섹션 내 문서들 */}
                    {section.docs.map((doc) => (
                      <DocumentTreeItem key={doc.id} doc={doc} />
                    ))}
                  </div>
                ))}
              </div>
            </div>

              {/* 우측: 문서 미리보기 */}
              <div className="flex-1 h-full overflow-auto">
                {selectedDoc ? (
                  <div className="h-full flex flex-col">
                  {/* 미리보기 헤더 */}
                  <div className="bg-muted/30 px-4 py-2 border-b border-border flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-3">
                      <h2 className="font-semibold text-sm">{selectedDoc.title}</h2>
                      <span className="text-xs text-muted-foreground">
                        {new Date(selectedDoc.updatedAt).toLocaleString("ko-KR")}
                      </span>
                    </div>
                    {/* 폴더가 아닌 경우에만 편집/공개 버튼 표시 */}
                    {!selectedDoc.isFolder && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            window.open(`/${selectedDoc.slug}`, "_blank");
                          }}
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          공개 문서
                        </Button>
                        <Button size="sm" onClick={handleEditDocument}>
                          <Pencil className="h-4 w-4 mr-1" />
                          편집
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* 미리보기 본문 */}
                  <div className="flex-1 overflow-auto p-6">
                    {isLoadingPreview ? (
                      <div className="flex items-center justify-center h-32">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
                      </div>
                    ) : (
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: previewHtml }}
                      />
                    )}
                  </div>
                </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <div className="text-center">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>좌측에서 문서를 선택하면</p>
                      <p>미리보기가 표시됩니다.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
