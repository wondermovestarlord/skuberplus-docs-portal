/**
 * Sidebar API - 제품별 사이드바 데이터
 *
 * 선택한 제품의 문서 트리를 섹션별로 그룹핑하여 반환
 * 공개 API (인증 불필요)
 *
 * @see 02-prd.md - F-020 트리 뷰
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * 문서 트리 노드 타입
 */
interface DocumentNode {
  id: string;
  title: string;
  slug: string;
  isFolder: boolean;
  order: number;
  children: DocumentNode[];
}

/**
 * 섹션 타입
 */
interface Section {
  name: string;
  order: number;
  documents: DocumentNode[];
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
  }>
): DocumentNode[] {
  const docMap = new Map<string, DocumentNode>();

  // 초기화
  for (const doc of documents) {
    docMap.set(doc.id, {
      id: doc.id,
      title: doc.title,
      slug: doc.slug,
      isFolder: doc.isFolder,
      order: doc.order,
      children: [],
    });
  }

  // 트리 구축
  const rootNodes: DocumentNode[] = [];

  for (const doc of documents) {
    const node = docMap.get(doc.id)!;
    if (doc.parentId === null) {
      rootNodes.push(node);
    } else {
      const parent = docMap.get(doc.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  // 정렬
  const sortNodes = (nodes: DocumentNode[]) => {
    nodes.sort((a, b) => a.order - b.order);
    for (const node of nodes) {
      if (node.children.length > 0) {
        sortNodes(node.children);
      }
    }
  };
  sortNodes(rootNodes);

  return rootNodes;
}

/**
 * 문서를 섹션별로 그룹핑
 *
 * @param documents - 전체 문서 배열 (섹션 정보 포함)
 * @returns 섹션 배열
 */
function groupBySection(
  documents: Array<{
    id: string;
    title: string;
    slug: string;
    isFolder: boolean;
    order: number;
    parentId: string | null;
    section: string | null;
    sectionOrder: number;
  }>
): Section[] {
  // 섹션별로 루트 문서 그룹핑
  const sectionMap = new Map<string, {
    order: number;
    rootDocs: typeof documents;
  }>();

  // 모든 문서의 ID를 수집
  const allDocIds = new Set(documents.map(d => d.id));

  for (const doc of documents) {
    // 루트 문서만 섹션에 직접 포함
    if (doc.parentId === null) {
      const sectionName = doc.section || "일반";
      if (!sectionMap.has(sectionName)) {
        sectionMap.set(sectionName, {
          order: doc.sectionOrder,
          rootDocs: [],
        });
      }
      sectionMap.get(sectionName)!.rootDocs.push(doc);
    }
  }

  // 섹션별로 트리 구축
  const sections: Section[] = [];

  for (const [sectionName, { order, rootDocs }] of sectionMap) {
    // 해당 섹션의 루트 문서와 그 자식들만 포함
    const rootIds = new Set(rootDocs.map(d => d.id));

    // 자식 문서 찾기 (재귀적으로)
    const findChildren = (parentId: string): typeof documents => {
      return documents.filter(d => d.parentId === parentId);
    };

    const collectAllDescendants = (parentId: string): typeof documents => {
      const children = findChildren(parentId);
      let result = [...children];
      for (const child of children) {
        result = result.concat(collectAllDescendants(child.id));
      }
      return result;
    };

    // 섹션에 포함될 모든 문서 수집
    let sectionDocs = [...rootDocs];
    for (const rootDoc of rootDocs) {
      sectionDocs = sectionDocs.concat(collectAllDescendants(rootDoc.id));
    }

    // 트리 구축
    const tree = buildDocumentTree(sectionDocs);

    sections.push({
      name: sectionName,
      order,
      documents: tree,
    });
  }

  // 섹션 순서대로 정렬
  sections.sort((a, b) => a.order - b.order);

  return sections;
}

/**
 * GET /api/sidebar/[productSlug]
 *
 * 제품의 문서 트리를 섹션별로 그룹핑하여 반환
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ productSlug: string }> }
) {
  try {
    const { productSlug } = await params;

    // 제품 조회
    const product = await prisma.product.findUnique({
      where: { slug: productSlug },
      select: {
        id: true,
        name: true,
        slug: true,
        icon: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { product: null, sections: [], documentTree: [] },
        { status: 404 }
      );
    }

    // 발행된 문서만 조회 (섹션 정보 포함)
    const documents = await prisma.document.findMany({
      where: {
        productId: product.id,
        isPublished: true,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        isFolder: true,
        order: true,
        parentId: true,
        section: true,
        sectionOrder: true,
      },
      orderBy: [{ sectionOrder: "asc" }, { order: "asc" }],
    });

    // 섹션별로 그룹핑
    const sections = groupBySection(documents);

    // 하위 호환을 위해 전체 트리도 반환
    const documentTree = buildDocumentTree(documents);

    return NextResponse.json({
      product: {
        name: product.name,
        slug: product.slug,
        icon: product.icon,
      },
      sections,
      documentTree, // 하위 호환
    });
  } catch (error) {
    console.error("Sidebar API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
