/**
 * Edit Document Page - 문서 편집
 *
 * 기존 문서를 편집하는 페이지
 * - TipTap 에디터 통합
 * - 제목/내용/발행 상태 수정
 * - 자동 저장 지원
 *
 * @see 02-prd.md - F-003 문서 수정
 * @see 03-architecture.md - 2.1.1 페이지 구조
 */
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { EditDocumentForm } from "./edit-document-form";

/**
 * 페이지 Props
 */
interface EditDocumentPageProps {
  params: Promise<{ product: string; slug: string }>;
}

/**
 * 문서 편집 페이지 컴포넌트
 *
 * @param props - EditDocumentPageProps
 * @returns 문서 편집 페이지 또는 리다이렉트/404
 */
export default async function EditDocumentPage({ params }: EditDocumentPageProps) {
  // 인증 확인
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/login");
  }

  const { product: productSlug, slug } = await params;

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

  // 문서 조회
  const document = await prisma.document.findFirst({
    where: {
      slug,
      productId: product.id,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      content: true,
      isFolder: true,
      isPublished: true,
      parentId: true,
      order: true,
      updatedAt: true,
      updater: {
        select: { name: true, email: true },
      },
    },
  });

  if (!document) {
    notFound();
  }

  // 부모 문서 선택을 위한 폴더 목록 조회 (자기 자신 제외)
  const folders = await prisma.document.findMany({
    where: {
      productId: product.id,
      isFolder: true,
      id: { not: document.id }, // 자기 자신 제외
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
        <h1 className="text-2xl font-bold">문서 편집</h1>
        <p className="text-muted-foreground mt-1">
          {product.name} &gt; {document.title}
        </p>
      </div>

      {/* 문서 편집 폼 */}
      <EditDocumentForm product={product} document={document} folders={folders} />
    </div>
  );
}

/**
 * 동적 메타데이터 생성
 */
export async function generateMetadata({ params }: EditDocumentPageProps) {
  const { product: productSlug, slug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: { id: true, name: true },
  });

  if (!product) {
    return { title: "문서 편집" };
  }

  const document = await prisma.document.findFirst({
    where: { slug, productId: product.id },
    select: { title: true },
  });

  if (!document) {
    return { title: "문서 편집" };
  }

  return {
    title: `${document.title} 편집 - ${product.name}`,
  };
}
