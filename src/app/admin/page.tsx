/**
 * Admin 대시보드 페이지
 *
 * 관리자 홈 페이지
 * - 전체 통계 (문서 수, 게시/임시저장)
 * - 제품별 문서 관리 진입점
 * - 최근 활동 요약
 *
 * @see TASK-056 - Admin 대시보드 페이지
 */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, CheckCircle, Clock, TrendingUp, Package } from "lucide-react";
import * as LucideIcons from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 제품 데이터 타입
 */
interface ProductData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  _count: {
    documents: number;
  };
}

/**
 * 통계 데이터 타입
 */
interface StatsData {
  totalDocuments: number;
  publishedDocuments: number;
  draftDocuments: number;
  recentUpdates: number;
}

/**
 * Admin 대시보드 페이지 컴포넌트
 */
export default function AdminDashboardPage() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * 대시보드 데이터 조회
   */
  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch("/api/admin/dashboard");

        if (!response.ok) {
          setError("오류가 발생했습니다.");
          return;
        }

        const data = await response.json();
        setProducts(data.products);
        setStats(data.stats);
      } catch {
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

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
        <button
          onClick={() => window.location.reload()}
          className="text-primary hover:underline"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-6xl">
        {/* 헤더 */}
        <header className="mb-8">
          <h1 className="text-2xl font-bold">관리자 대시보드</h1>
          <p className="text-muted-foreground mt-1">
            문서 포털을 관리합니다.
          </p>
        </header>

        {/* 통계 카드 - ShadCN Card 사용 */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <StatCard
              title="전체 문서"
              value={stats.totalDocuments}
              icon={<FileText className="h-5 w-5 text-blue-500" />}
              description="등록된 전체 문서 수"
            />
            <StatCard
              title="게시됨"
              value={stats.publishedDocuments}
              icon={<CheckCircle className="h-5 w-5 text-green-500" />}
              description="공개 상태 문서"
            />
            <StatCard
              title="임시저장"
              value={stats.draftDocuments}
              icon={<Clock className="h-5 w-5 text-yellow-500" />}
              description="비공개 상태 문서"
            />
            <StatCard
              title="최근 업데이트"
              value={stats.recentUpdates}
              icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
              description="7일 내 수정"
            />
          </div>
        )}

        {/* 제품 목록 */}
        <section>
          <h2 className="text-lg font-semibold mb-4">제품별 문서 관리</h2>

          {products.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
              제품이 없습니다. 먼저 제품을 추가해주세요.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * 통계 카드 컴포넌트 (ShadCN Card 기반)
 */
function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <Card className="rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

/**
 * 제품 아이콘 반환 (DB에 저장된 아이콘 이름 사용)
 *
 * @param iconName - Lucide 아이콘 이름 (예: "Rocket", "BarChart3")
 */
function getProductIcon(iconName: string | null) {
  if (!iconName) {
    return <Package className="h-5 w-5 text-primary" />;
  }

  // Lucide 아이콘에서 동적으로 가져오기
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const IconComponent = (LucideIcons as any)[iconName];

  if (IconComponent) {
    return <IconComponent className="h-5 w-5 text-primary" />;
  }

  return <Package className="h-5 w-5 text-primary" />;
}

/**
 * 제품 카드 컴포넌트 (ShadCN Card 기반, DB 저장 아이콘 사용)
 */
function ProductCard({ product }: { product: ProductData }) {
  return (
    <Link href={`/admin/docs/${product.slug}`}>
      <Card className="rounded-xl hover:border-primary transition-colors cursor-pointer">
        <CardHeader className="flex flex-row items-start gap-3">
          {getProductIcon(product.icon)}
          <div className="flex-1">
            <CardTitle className="text-lg">{product.name}</CardTitle>
            {product.description && (
              <CardDescription className="line-clamp-2">
                {product.description}
              </CardDescription>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-primary font-medium">
            {product._count.documents}개 문서
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
