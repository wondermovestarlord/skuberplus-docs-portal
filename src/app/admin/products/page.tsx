/**
 * 솔루션 관리 페이지
 *
 * 솔루션(Product) 추가/수정/삭제 관리
 * - 솔루션 목록 표시
 * - 새 솔루션 추가 모달
 * - 솔루션 수정/삭제
 *
 * @see /api/admin/products - API 엔드포인트
 */
"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IconPicker, getIconByValue } from "@/components/ui/icon-picker";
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

/**
 * Product 타입
 */
interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  order: number;
  _count: {
    documents: number;
  };
}

/**
 * 폼 데이터 타입
 */
interface FormData {
  name: string;
  slug: string;
  description: string;
  icon: string;
}

/**
 * 솔루션 관리 페이지 컴포넌트
 */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 모달 상태
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // 폼 상태
  const [formData, setFormData] = useState<FormData>({
    name: "",
    slug: "",
    description: "",
    icon: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * 솔루션 목록 조회
   */
  const fetchProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/admin/products");

      if (!response.ok) {
        throw new Error("솔루션 목록을 불러오는 데 실패했습니다.");
      }

      const data = await response.json();
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  /**
   * 슬러그 자동 생성
   */
  const generateSlug = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9가-힣\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/[가-힣]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  /**
   * 폼 데이터 변경 핸들러
   */
  const handleFormChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };

      // name 변경 시 slug 자동 생성 (slug가 비어있거나 자동 생성된 값일 때만)
      if (field === "name" && (!prev.slug || prev.slug === generateSlug(prev.name))) {
        updated.slug = generateSlug(value);
      }

      return updated;
    });
    setFormError(null);
  };

  /**
   * 폼 초기화
   */
  const resetForm = () => {
    setFormData({ name: "", slug: "", description: "", icon: "" });
    setFormError(null);
  };

  /**
   * 솔루션 생성
   */
  const handleCreate = async () => {
    if (!formData.name || !formData.slug) {
      setFormError("솔루션명과 슬러그는 필수입니다.");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setFormError(data.error || "솔루션 생성에 실패했습니다.");
        return;
      }

      setIsCreateOpen(false);
      resetForm();
      fetchProducts();
    } catch {
      setFormError("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 솔루션 수정
   */
  const handleEdit = async () => {
    if (!selectedProduct || !formData.name || !formData.slug) {
      setFormError("솔루션명과 슬러그는 필수입니다.");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/admin/product/${selectedProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setFormError(data.error || "솔루션 수정에 실패했습니다.");
        return;
      }

      setIsEditOpen(false);
      setSelectedProduct(null);
      resetForm();
      fetchProducts();
    } catch {
      setFormError("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 솔루션 삭제
   */
  const handleDelete = async () => {
    if (!selectedProduct) return;

    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/admin/product/${selectedProduct.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "솔루션 삭제에 실패했습니다.");
        setIsDeleteOpen(false);
        setSelectedProduct(null);
        return;
      }

      setIsDeleteOpen(false);
      setSelectedProduct(null);
      fetchProducts();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 수정 모달 열기
   */
  const openEditModal = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      icon: product.icon || "",
    });
    setIsEditOpen(true);
  };

  /**
   * 삭제 확인 모달 열기
   */
  const openDeleteModal = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteOpen(true);
  };

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">솔루션 관리</h1>
          <p className="text-muted-foreground mt-1">
            문서 포털에 표시될 솔루션을 관리합니다.
          </p>
        </div>

        {/* 새 솔루션 추가 버튼 */}
        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              새 솔루션
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>새 솔루션 추가</DialogTitle>
              <DialogDescription>
                새로운 솔루션을 추가합니다. 솔루션명과 슬러그는 필수입니다.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">솔루션명 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleFormChange("name", e.target.value)}
                  placeholder="예: Skuber+ Client"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">슬러그 *</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => handleFormChange("slug", e.target.value)}
                  placeholder="예: skuber-client"
                />
                <p className="text-xs text-muted-foreground">
                  URL에 사용됩니다. 영문 소문자, 숫자, 하이픈만 사용 가능
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">설명</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleFormChange("description", e.target.value)}
                  placeholder="솔루션에 대한 간단한 설명"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>아이콘</Label>
                <IconPicker
                  value={formData.icon}
                  onChange={(value) => handleFormChange("icon", value)}
                  placeholder="아이콘 선택"
                />
              </div>

              {formError && (
                <p className="text-sm text-destructive">{formError}</p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                취소
              </Button>
              <Button onClick={handleCreate} disabled={isSubmitting}>
                {isSubmitting ? "생성 중..." : "생성"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-lg">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-4 underline"
          >
            닫기
          </button>
        </div>
      )}

      {/* 솔루션 목록 */}
      <div className="grid gap-4">
        {products.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            <Package className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>등록된 솔루션이 없습니다.</p>
            <p className="text-sm mt-1">새 솔루션 버튼을 클릭하여 추가해주세요.</p>
          </div>
        ) : (
          products.map((product) => (
            <div
              key={product.id}
              className="flex items-center justify-between p-4 bg-card border border-border rounded-lg"
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                  {getIconByValue(product.icon, "h-5 w-5")}
                </div>
                <div>
                  <h3 className="font-semibold">{product.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    /{product.slug} · {product._count.documents}개 문서
                  </p>
                  {product.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {product.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEditModal(product)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openDeleteModal(product)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 수정 모달 */}
      <Dialog open={isEditOpen} onOpenChange={(open) => {
        setIsEditOpen(open);
        if (!open) {
          setSelectedProduct(null);
          resetForm();
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>솔루션 수정</DialogTitle>
            <DialogDescription>
              솔루션 정보를 수정합니다.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">솔루션명 *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-slug">슬러그 *</Label>
              <Input
                id="edit-slug"
                value={formData.slug}
                onChange={(e) => handleFormChange("slug", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">설명</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => handleFormChange("description", e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>아이콘</Label>
              <IconPicker
                value={formData.icon}
                onChange={(value) => handleFormChange("icon", value)}
                placeholder="아이콘 선택"
              />
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              취소
            </Button>
            <Button onClick={handleEdit} disabled={isSubmitting}>
              {isSubmitting ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 삭제 확인 모달 */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>솔루션 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{selectedProduct?.name}&quot; 솔루션을 삭제하시겠습니까?
              {selectedProduct && selectedProduct._count.documents > 0 && (
                <span className="block mt-2 text-destructive">
                  이 솔루션에 {selectedProduct._count.documents}개의 문서가 있어
                  삭제할 수 없습니다.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isSubmitting || (selectedProduct?._count.documents ?? 0) > 0}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? "삭제 중..." : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
