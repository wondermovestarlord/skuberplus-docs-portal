/**
 * Product Page - 제품별 문서 목록
 *
 * 특정 제품의 문서 트리를 표시하고
 * 첫 번째 문서가 있으면 자동 리다이렉트
 *
 * @see 02-prd.md - F-020 트리 뷰
 * @see 03-architecture.md - 2.1.1 페이지 구조
 */
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, FolderOpen } from "lucide-react";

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
 * 플랫 문서 배열을 트리 구조로 변환
 *
 * @param documents - 플랫 문서 배열
 * @returns 트리 구조 문서 배열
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
 * 트리에서 첫 번째 문서(비폴더) 찾기
 *
 * @param nodes - 문서 트리
 * @returns 첫 번째 문서의 slug 또는 null
 */
function findFirstDocument(nodes: DocumentNode[]): string | null {
  for (const node of nodes) {
    if (!node.isFolder) {
      return node.slug;
    }
    if (node.children.length > 0) {
      const found = findFirstDocument(node.children);
      if (found) return found;
    }
  }
  return null;
}

/**
 * 문서 트리 아이템 컴포넌트
 */
function DocumentTreeItem({
  node,
  productSlug,
  depth = 0,
}: {
  node: DocumentNode;
  productSlug: string;
  depth?: number;
}) {
  const paddingLeft = depth * 16;

  if (node.isFolder) {
    return (
      <div className="mb-2">
        <div
          className="flex items-center gap-2 py-2 text-muted-foreground"
          style={{ paddingLeft }}
        >
          <FolderOpen className="h-4 w-4" />
          <span className="font-medium">{node.title}</span>
        </div>
        {node.children.length > 0 && (
          <div className="border-l border-border ml-2">
            {node.children.map((child) => (
              <DocumentTreeItem
                key={child.id}
                node={child}
                productSlug={productSlug}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // slug는 이미 "productSlug/docSlug" 형식으로 저장되어 있음
  return (
    <Link
      href={`/${node.slug}`}
      className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-muted transition-colors"
      style={{ paddingLeft }}
    >
      <FileText className="h-4 w-4 text-primary" />
      <span>{node.title}</span>
    </Link>
  );
}

/**
 * 제품 페이지 Props
 */
interface ProductPageProps {
  params: Promise<{ product: string }>;
}

/**
 * 제품 페이지 컴포넌트
 *
 * @param props - ProductPageProps
 * @returns 제품 페이지 또는 404
 */
export default async function ProductPage({ params }: ProductPageProps) {
  const { product: productSlug } = await params;

  // 제품 조회
  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      icon: true,
    },
  });

  if (!product) {
    notFound();
  }

  // 발행된 문서 조회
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
    },
    orderBy: [{ parentId: "asc" }, { order: "asc" }],
  });

  // 트리 구조로 변환
  const documentTree = buildDocumentTree(documents);

  // 첫 번째 문서가 있으면 자동 리다이렉트
  // slug는 "productSlug/docSlug" 형식으로 저장되어 있으므로 그대로 사용
  const firstDocSlug = findFirstDocument(documentTree);
  if (firstDocSlug) {
    // slug가 이미 "skuber-client/getting-started" 형식이므로 그대로 리다이렉트
    redirect(`/${firstDocSlug}`);
  }

  // 문서가 없는 경우 빈 상태 표시
  return (
    <div className="max-w-4xl mx-auto">
      {/* 제품 헤더 */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          {product.icon && <span className="text-4xl">{product.icon}</span>}
          {product.name}
        </h1>
        {product.description && (
          <p className="mt-2 text-muted-foreground text-lg">
            {product.description}
          </p>
        )}
      </div>

      {/* 문서 목록 */}
      {documentTree.length > 0 ? (
        <div className="bg-card rounded-lg border p-6">
          <h2 className="text-xl font-semibold mb-4">문서 목록</h2>
          <div className="space-y-1">
            {documentTree.map((node) => (
              <DocumentTreeItem
                key={node.id}
                node={node}
                productSlug={productSlug}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-card rounded-lg border p-12 text-center">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">문서가 없습니다</h2>
          <p className="text-muted-foreground">
            이 제품에 대한 문서가 아직 작성되지 않았습니다.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * 동적 메타데이터 생성
 */
export async function generateMetadata({ params }: ProductPageProps) {
  const { product: productSlug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: { name: true, description: true },
  });

  if (!product) {
    return { title: "제품을 찾을 수 없음" };
  }

  return {
    title: `${product.name} - 문서`,
    description: product.description || `${product.name} 제품 문서`,
  };
}
