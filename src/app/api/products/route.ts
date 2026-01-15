/**
 * GET /api/products API Route
 *
 * 모든 제품(솔루션) 목록을 조회하는 API
 * - Skuber+ Client
 * - 옵저버빌리티
 * - 옵티마이즈
 *
 * @see TASK-026 - GET /api/products
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Product 응답 타입
 */
interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  order: number;
}

/**
 * GET /api/products
 *
 * 모든 제품 목록을 order 기준 오름차순으로 조회
 *
 * @returns 200: { products: ProductResponse[] }
 * @returns 500: { error: string }
 */
export async function GET(): Promise<NextResponse> {
  try {
    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        order: true,
      },
      orderBy: {
        order: "asc",
      },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json(
      { error: "제품 목록을 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
