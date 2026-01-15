/**
 * New Document Page - 새 문서 생성
 *
 * 특정 제품에 새 문서를 생성하는 페이지
 * - TipTap 에디터 통합
 * - 제목/내용/발행 상태 설정
 * - 부모 문서 선택 (폴더 구조)
 *
 * @see 02-prd.md - F-001 문서 생성
 * @see 03-architecture.md - 2.1.1 페이지 구조
 */
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NewDocumentForm } from "./new-document-form";

/**
 * 페이지 Props
 */
interface NewDocumentPageProps {
  params: Promise<{ product: string }>;
}

/**
 * 새 문서 생성 페이지 컴포넌트
 *
 * @param props - NewDocumentPageProps
 * @returns 새 문서 생성 페이지 또는 리다이렉트
 */
export default async function NewDocumentPage({ params }: NewDocumentPageProps) {
  // 인증 확인
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/login");
  }

  const { product: productSlug } = await params;

  // 제품 조회
  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  if (!product) {
    notFound();
  }

  // 부모 문서 선택을 위한 기존 폴더 목록 조회
  const folders = await prisma.document.findMany({
    where: {
      productId: product.id,
      isFolder: true,
    },
    select: {
      id: true,
      title: true,
      parentId: true,
    },
    orderBy: [{ parentId: "asc" }, { order: "asc" }],
  });

  return (
    <div className="max-w-4xl mx-auto">
      {/* 헤더 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">새 문서 작성</h1>
        <p className="text-muted-foreground mt-1">
          {product.name}에 새 문서를 작성합니다.
        </p>
      </div>

      {/* 문서 생성 폼 */}
      <NewDocumentForm product={product} folders={folders} />
    </div>
  );
}

/**
 * 동적 메타데이터 생성
 */
export async function generateMetadata({ params }: NewDocumentPageProps) {
  const { product: productSlug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: { name: true },
  });

  if (!product) {
    return { title: "새 문서 작성" };
  }

  return {
    title: `새 문서 작성 - ${product.name}`,
  };
}
