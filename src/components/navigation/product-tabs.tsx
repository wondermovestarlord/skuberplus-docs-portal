"use client";

/**
 * ProductTabs - 제품별 탭 전환 컴포넌트
 *
 * 문서 포털의 제품 선택 탭
 * - 제품 목록을 탭으로 표시
 * - 탭 클릭 시 해당 제품의 트리 로드
 * - 현재 선택 제품 하이라이트
 *
 * @see TASK-039 - ProductTabs 컴포넌트
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * 제품 타입
 */
export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  order: number;
}

/**
 * ProductTabs Props
 */
export interface ProductTabsProps {
  /** 제품 목록 */
  products: Product[];
  /** 현재 선택된 제품 slug */
  currentProductSlug: string;
  /** 제품 변경 콜백 */
  onProductChange: (slug: string) => void;
  /** 로딩 상태 */
  isLoading?: boolean;
}

/**
 * ProductTabs 컴포넌트
 *
 * @param props - ProductTabsProps
 * @returns 제품 탭 컴포넌트
 */
export function ProductTabs({
  products,
  currentProductSlug,
  onProductChange,
  isLoading = false,
}: ProductTabsProps) {
  // 로딩 상태
  if (isLoading) {
    return (
      <div
        data-testid="product-tabs-skeleton"
        className="flex gap-2 p-2 border-b"
      >
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-24" />
      </div>
    );
  }

  // 빈 상태
  if (products.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground text-sm">
        제품이 없습니다.
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label="제품 선택"
      className="flex gap-1 p-2 border-b border-border overflow-x-auto"
    >
      {products.map((product) => {
        const isSelected = product.slug === currentProductSlug;
        return (
          <button
            key={product.id}
            role="tab"
            aria-selected={isSelected}
            aria-controls={`panel-${product.slug}`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onProductChange(product.slug)}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "whitespace-nowrap",
              isSelected
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {product.name}
          </button>
        );
      })}
    </div>
  );
}

export default ProductTabs;
