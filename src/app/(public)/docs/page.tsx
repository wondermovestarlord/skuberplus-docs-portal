/**
 * Docs Home Page - 문서 포털 메인 페이지
 *
 * 모든 제품(솔루션)을 카드 형태로 보여주고
 * 클릭 시 해당 제품의 문서 목록으로 이동
 *
 * 참고: https://docs.cast.ai/docs/getting-started
 *
 * @see 02-prd.md - F-050 공개 사이트
 * @see 02-prd.md - 7.1 레이아웃 구조
 */
import Link from "next/link";
import { prisma } from "@/lib/prisma";

/** 빌드 시점이 아닌 런타임에 렌더링 */
export const dynamic = "force-dynamic";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, ArrowRight } from "lucide-react";
import { getIconByValue } from "@/lib/icons";

/**
 * 제품 카드 컴포넌트
 */
function ProductCard({
  product,
  documentCount,
}: {
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
  };
  documentCount: number;
}) {
  return (
    <Link href={`/${product.slug}`}>
      <Card className="h-full transition-all hover:border-primary hover:shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-muted">
              {getIconByValue(product.icon, "h-6 w-6")}
            </div>
            <div>
              <CardTitle className="text-xl">{product.name}</CardTitle>
              <CardDescription className="mt-1">
                {documentCount}개의 문서
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            {product.description || "솔루션 문서를 확인하세요."}
          </p>
          <div className="flex items-center text-primary text-sm font-medium">
            문서 보기
            <ArrowRight className="h-4 w-4 ml-1" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

/**
 * 문서 포털 메인 페이지 컴포넌트
 */
export default async function DocsHomePage() {
  // 모든 제품과 문서 수 조회
  const products = await prisma.product.findMany({
    orderBy: { order: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      icon: true,
      _count: {
        select: {
          documents: {
            where: { isPublished: true, isFolder: false },
          },
        },
      },
    },
  });

  return (
    <div className="max-w-6xl mx-auto">
      {/* 페이지 헤더 */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">
          Skuber<sup className="text-2xl">+</sup> Suite 시작하기
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          설치부터 API 활용까지, 필요한 모든 문서를 한곳에서 확인하세요.
        </p>
      </div>

      {/* 제품 카드 그리드 */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              documentCount={product._count.documents}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">
            아직 등록된 제품이 없습니다
          </h2>
          <p className="text-muted-foreground">
            관리자가 제품과 문서를 추가하면 여기에 표시됩니다.
          </p>
        </div>
      )}

    </div>
  );
}

/**
 * 메타데이터
 */
export const metadata = {
  title: "Skuber+ Suite 시작하기",
  description: "설치부터 API 활용까지, 필요한 모든 문서를 한곳에서 확인하세요.",
};
