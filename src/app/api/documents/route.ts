/**
 * GET /api/documents API Route
 *
 * 특정 제품의 문서 목록을 트리 구조로 조회하는 API
 * - productId 필터링 필수
 * - isPublished=true 문서만 조회
 * - 트리 구조로 변환하여 반환
 *
 * @see TASK-027 - GET /api/documents
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Document 응답 타입
 */
interface DocumentNode {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
  order: number;
  parentId: string | null;
  productSlug: string;
  children: DocumentNode[];
}

/**
 * 플랫 문서 배열을 트리 구조로 변환
 */
function buildDocumentTree(
  documents: Array<{
    id: string;
    title: string;
    slug: string;
    isFolder: boolean;
    order: number;
    parentId: string | null;
    product: { slug: string };
  }>
): DocumentNode[] {
  // ID별 문서 맵 생성
  const docMap = new Map<string, DocumentNode>();

  // 초기화: 모든 문서를 맵에 추가
  for (const doc of documents) {
    docMap.set(doc.id, {
      id: doc.id,
      title: doc.title,
      slug: doc.slug,
      isFolder: doc.isFolder,
      order: doc.order,
      parentId: doc.parentId,
      productSlug: doc.product.slug,
      children: [],
    });
  }

  // 트리 구축
  const rootNodes: DocumentNode[] = [];

  for (const doc of documents) {
    const node = docMap.get(doc.id)!;

    if (doc.parentId === null) {
      // 루트 노드
      rootNodes.push(node);
    } else {
      // 부모에 children으로 추가
      const parent = docMap.get(doc.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  // children 정렬 (order 기준)
  const sortChildren = (nodes: DocumentNode[]) => {
    nodes.sort((a, b) => a.order - b.order);
    for (const node of nodes) {
      if (node.children.length > 0) {
        sortChildren(node.children);
      }
    }
  };

  sortChildren(rootNodes);
  rootNodes.sort((a, b) => a.order - b.order);

  return rootNodes;
}

/**
 * GET /api/documents
 *
 * 특정 제품의 문서 목록을 트리 구조로 조회
 *
 * @param request - NextRequest (쿼리: productId 필수)
 * @returns 200: { documents: DocumentNode[] }
 * @returns 400: { error: string } - productId 누락
 * @returns 500: { error: string }
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    // productId 필수 검증
    if (!productId) {
      return NextResponse.json(
        { error: "productId는 필수입니다." },
        { status: 400 }
      );
    }

    // 발행된 문서만 조회
    const documents = await prisma.document.findMany({
      where: {
        productId,
        isPublished: true,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        isFolder: true,
        order: true,
        parentId: true,
        product: {
          select: {
            slug: true,
          },
        },
      },
      orderBy: [{ parentId: "asc" }, { order: "asc" }],
    });

    // 트리 구조로 변환
    const documentTree = buildDocumentTree(documents);

    return NextResponse.json({ documents: documentTree });
  } catch (error) {
    console.error("Failed to fetch documents:", error);
    return NextResponse.json(
      { error: "문서 목록을 불러오는 데 실패했습니다." },
      { status: 500 }
    );
  }
}
