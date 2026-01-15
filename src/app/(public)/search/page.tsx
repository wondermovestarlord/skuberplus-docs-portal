/**
 * Search Page - 검색 결과 페이지
 *
 * 문서 제목 및 내용에서 키워드 검색
 * 결과를 하이라이트하여 표시
 *
 * @see 02-prd.md - F-030 키워드 검색
 * @see 02-prd.md - F-031 검색 결과
 */
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Search, FileText, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/** 런타임 렌더링 */
export const dynamic = "force-dynamic";

/**
 * 검색 결과 Props
 */
interface SearchPageProps {
  searchParams: Promise<{ q?: string; product?: string }>;
}

/**
 * 텍스트에서 검색어 주변 컨텍스트 추출
 *
 * @param text - 전체 텍스트
 * @param query - 검색어
 * @param contextLength - 검색어 주변 문자 수
 * @returns 컨텍스트가 포함된 텍스트
 */
function extractContext(text: string, query: string, contextLength = 100): string {
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const index = lowerText.indexOf(lowerQuery);

  if (index === -1) {
    // 검색어가 없으면 앞부분만 반환
    return text.substring(0, contextLength * 2) + (text.length > contextLength * 2 ? "..." : "");
  }

  const start = Math.max(0, index - contextLength);
  const end = Math.min(text.length, index + query.length + contextLength);

  let result = "";
  if (start > 0) result += "...";
  result += text.substring(start, end);
  if (end < text.length) result += "...";

  return result;
}

/**
 * 검색 결과 아이템 컴포넌트
 */
function SearchResultItem({
  result,
  query,
}: {
  result: {
    id: string;
    title: string;
    content: string;
    slug: string;
    product: { name: string; slug: string; icon: string | null };
  };
  query: string;
}) {
  const context = extractContext(result.content, query);

  // 검색어 하이라이트
  const highlightedContext = context.replace(
    new RegExp(`(${query})`, "gi"),
    '<mark class="bg-yellow-500/30 text-foreground">$1</mark>'
  );

  const highlightedTitle = result.title.replace(
    new RegExp(`(${query})`, "gi"),
    '<mark class="bg-yellow-500/30 text-foreground">$1</mark>'
  );

  return (
    <Link
      href={`/${result.slug}`}
      className="block p-4 rounded-lg border hover:border-primary hover:bg-muted/50 transition-colors"
    >
      <div className="flex items-start gap-3">
        <FileText className="h-5 w-5 text-primary mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          {/* 제목 */}
          <h3
            className="font-semibold text-lg mb-1"
            dangerouslySetInnerHTML={{ __html: highlightedTitle }}
          />

          {/* 제품 경로 */}
          <div className="text-sm text-muted-foreground mb-2">
            {result.product.icon && <span className="mr-1">{result.product.icon}</span>}
            {result.product.name} / {result.slug.split("/").slice(1).join(" / ")}
          </div>

          {/* 내용 미리보기 */}
          <p
            className="text-sm text-muted-foreground line-clamp-2"
            dangerouslySetInnerHTML={{ __html: highlightedContext }}
          />
        </div>
      </div>
    </Link>
  );
}

/**
 * 검색 페이지 컴포넌트
 */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q: query = "", product: productFilter } = await searchParams;

  // 검색 결과 조회
  let results: Array<{
    id: string;
    title: string;
    content: string;
    slug: string;
    product: { name: string; slug: string; icon: string | null };
  }> = [];

  if (query.trim()) {
    results = await prisma.document.findMany({
      where: {
        isPublished: true,
        isFolder: false,
        OR: [
          { title: { contains: query } },
          { content: { contains: query } },
        ],
        ...(productFilter && {
          product: { slug: productFilter },
        }),
      },
      select: {
        id: true,
        title: true,
        content: true,
        slug: true,
        product: {
          select: { name: true, slug: true, icon: true },
        },
      },
      take: 50,
      orderBy: { updatedAt: "desc" },
    });
  }

  // 제품 목록 (필터용)
  const products = await prisma.product.findMany({
    orderBy: { order: "asc" },
    select: { name: true, slug: true, icon: true },
  });

  return (
    <div className="max-w-4xl mx-auto">
      {/* 헤더 */}
      <div className="mb-8">
        <Link
          href="/docs"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          홈으로
        </Link>

        <h1 className="text-3xl font-bold mb-4">검색</h1>

        {/* 검색 폼 */}
        <form className="flex gap-2" action="/search" method="GET">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="문서 검색..."
              className="pl-10"
            />
          </div>
          <Button type="submit">검색</Button>
        </form>

        {/* 제품 필터 */}
        <div className="flex gap-2 mt-4 flex-wrap">
          <Link
            href={`/search?q=${encodeURIComponent(query)}`}
            className={`px-3 py-1 text-sm rounded-full border transition-colors ${
              !productFilter
                ? "bg-primary text-primary-foreground border-primary"
                : "hover:border-primary"
            }`}
          >
            전체
          </Link>
          {products.map((product) => (
            <Link
              key={product.slug}
              href={`/search?q=${encodeURIComponent(query)}&product=${product.slug}`}
              className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                productFilter === product.slug
                  ? "bg-primary text-primary-foreground border-primary"
                  : "hover:border-primary"
              }`}
            >
              {product.icon && <span className="mr-1">{product.icon}</span>}
              {product.name}
            </Link>
          ))}
        </div>
      </div>

      {/* 검색 결과 */}
      {query.trim() ? (
        <>
          <div className="text-sm text-muted-foreground mb-4">
            &quot;{query}&quot; 검색 결과: {results.length}개
          </div>

          {results.length > 0 ? (
            <div className="space-y-4">
              {results.map((result) => (
                <SearchResultItem
                  key={result.id}
                  result={result}
                  query={query}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">검색 결과가 없습니다</p>
              <p className="text-sm mt-2">다른 검색어를 시도해보세요</p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg">검색어를 입력하세요</p>
          <p className="text-sm mt-2">문서 제목과 내용에서 검색합니다</p>
        </div>
      )}
    </div>
  );
}

/**
 * 메타데이터
 */
export const metadata = {
  title: "검색 - Docs Portal",
  description: "문서 검색",
};
