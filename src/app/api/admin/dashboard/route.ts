/**
 * GET /api/admin/dashboard API Route
 *
 * Admin 대시보드용 데이터를 조회하는 API
 * - 제품 목록 (문서 개수 포함)
 * - 전체 통계 (총 문서, 게시됨, 임시저장, 최근 업데이트)
 *
 * @see TASK-056 - Admin 대시보드 페이지
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * 제품 응답 타입 (문서 개수 포함)
 */
interface ProductWithCount {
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
 * 통계 응답 타입
 */
interface DashboardStats {
  totalDocuments: number;
  publishedDocuments: number;
  draftDocuments: number;
  recentUpdates: number;
}

/**
 * GET /api/admin/dashboard
 *
 * Admin 대시보드용 데이터 조회
 *
 * @returns 200: { products: ProductWithCount[], stats: DashboardStats }
 * @returns 500: { error: string }
 */
export async function GET(): Promise<NextResponse> {
  try {
    // 제품 목록 조회 (문서 개수 및 아이콘 포함)
    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        _count: {
          select: { documents: true },
        },
      },
      orderBy: {
        order: "asc",
      },
    });

    // 7일 전 날짜 계산
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // 통계 조회 (병렬 실행)
    const [totalDocuments, publishedDocuments, draftDocuments, recentUpdates] =
      await Promise.all([
        // 전체 문서 수
        prisma.document.count(),
        // 게시된 문서 수
        prisma.document.count({
          where: { isPublished: true },
        }),
        // 임시저장 문서 수
        prisma.document.count({
          where: { isPublished: false },
        }),
        // 최근 7일간 업데이트된 문서 수
        prisma.document.count({
          where: {
            updatedAt: {
              gte: sevenDaysAgo,
            },
          },
        }),
      ]);

    const stats: DashboardStats = {
      totalDocuments,
      publishedDocuments,
      draftDocuments,
      recentUpdates,
    };

    return NextResponse.json({
      products: products as ProductWithCount[],
      stats,
    });
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    return NextResponse.json(
      { error: "대시보드 데이터를 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
