/**
 * GET /api/search API Route
 *
 * 문서 검색 API
 * - 제목, 내용에서 검색 (대소문자 무시)
 * - 공개된 문서만 검색
 * - 발췌문 생성
 * - SQLite 호환 (LIKE 연산자 사용)
 *
 * @see TASK-035 - GET /api/search
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * 검색 결과 타입
 */
interface SearchResult {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  product: {
    slug: string;
    name: string;
  };
}

/**
 * 발췌문 생성 (최대 200자)
 * 검색어 주변 텍스트를 추출하여 컨텍스트 제공
 *
 * @param content - 원본 마크다운 콘텐츠
 * @param query - 검색어 (하이라이팅용)
 * @param maxLength - 최대 길이
 */
function createExcerpt(
  content: string,
  query?: string,
  maxLength: number = 200
): string {
  // 마크다운 문법 제거
  const plainText = content
    .replace(/#{1,6}\s/g, "") // 헤딩
    .replace(/\*\*|__/g, "") // 굵게
    .replace(/\*|_/g, "") // 기울임
    .replace(/`{1,3}[^`]*`{1,3}/g, "") // 코드
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // 링크
    .replace(/\n+/g, " ") // 줄바꿈
    .trim();

  // 검색어가 있으면 해당 위치 주변 텍스트 추출
  if (query) {
    const lowerText = plainText.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const index = lowerText.indexOf(lowerQuery);

    if (index !== -1) {
      // 검색어 주변 텍스트 추출 (앞뒤 여유분 포함)
      const start = Math.max(0, index - 50);
      const end = Math.min(plainText.length, index + query.length + 150);
      let excerpt = plainText.substring(start, end);

      // 앞뒤에 말줄임표 추가
      if (start > 0) excerpt = "..." + excerpt;
      if (end < plainText.length) excerpt = excerpt + "...";

      return excerpt;
    }
  }

  // 기본: 앞부분 추출
  if (plainText.length <= maxLength) {
    return plainText;
  }

  return plainText.substring(0, maxLength) + "...";
}

/**
 * GET /api/search
 *
 * 문서 검색
 * SQLite에서는 mode: "insensitive"가 지원되지 않으므로
 * 대소문자를 모두 포함하는 contains 패턴 사용
 *
 * @param request - NextRequest with query params
 * @returns 200: { results: SearchResult[], total: number, query: string }
 * @returns 400: { error: string } - 잘못된 요청
 * @returns 500: { error: string } - 서버 오류
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();
    const productSlug = searchParams.get("product");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    // 빈 쿼리 시 빈 배열 반환
    if (!query) {
      return NextResponse.json({ results: [], total: 0, query: "" });
    }

    // 검색어 길이 제한 (SQL 인젝션 방지 + 성능)
    if (query.length > 100) {
      return NextResponse.json(
        { error: "검색어가 너무 깁니다. (최대 100자)" },
        { status: 400 }
      );
    }

    // SQLite 호환 검색 조건 구성
    // SQLite의 LIKE는 기본적으로 대소문자 구분하지만,
    // contains는 Prisma가 LIKE '%query%'로 변환하고
    // SQLite는 ASCII 문자에 대해 기본적으로 case-insensitive
    const whereCondition: Prisma.DocumentWhereInput = {
      isPublished: true,
      isFolder: false,
      OR: [
        { title: { contains: query } },
        { content: { contains: query } },
      ],
    };

    // 제품 필터링
    if (productSlug) {
      whereCondition.product = { slug: productSlug };
    }

    // 검색 실행
    const documents = await prisma.document.findMany({
      where: whereCondition,
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
      take: limit,
      orderBy: { updatedAt: "desc" },
    });

    // 결과 변환
    const results: SearchResult[] = documents.map((doc) => ({
      id: doc.id,
      title: doc.title,
      slug: doc.slug,
      excerpt: createExcerpt(doc.content, query),
      product: doc.product,
    }));

    return NextResponse.json({
      results,
      total: results.length,
      query,
    });
  } catch (error) {
    console.error("Search failed:", error);

    // 상세 에러 로깅 (개발 환경)
    if (process.env.NODE_ENV === "development") {
      console.error("Search error details:", {
        name: error instanceof Error ? error.name : "Unknown",
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    }

    return NextResponse.json(
      { error: "검색에 실패했습니다.", results: [], total: 0 },
      { status: 500 }
    );
  }
}
