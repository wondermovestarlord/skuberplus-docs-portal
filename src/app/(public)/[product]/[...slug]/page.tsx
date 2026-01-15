/**
 * Document Page - 문서 상세 페이지
 *
 * 특정 문서의 내용을 렌더링
 * - 마크다운을 HTML로 변환하여 표시
 * - TOC (목차) 표시
 * - Mermaid 다이어그램 지원
 *
 * @see 02-prd.md - F-002 문서 조회
 * @see 03-architecture.md - 2.1.1 페이지 구조
 */
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { marked } from "marked";
import { DocumentViewer } from "@/components/viewer/document-viewer";
import { TOC } from "@/components/navigation/toc";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * 문서 페이지 Props
 *
 * slug는 catch-all route로 배열로 들어옴
 * 예: /skuber-client/installation/requirements → slug: ["installation", "requirements"]
 */
interface DocumentPageProps {
  params: Promise<{ product: string; slug: string[] }>;
}

/**
 * 마크다운을 HTML로 변환
 *
 * @param markdown - 마크다운 문자열
 * @returns HTML 문자열
 */
async function markdownToHtml(markdown: string): Promise<string> {
  // marked 옵션 설정
  marked.setOptions({
    gfm: true, // GitHub Flavored Markdown
    breaks: true, // 줄바꿈을 <br>로 변환
  });

  // 헤딩에 ID 추가 (TOC 연동)
  const renderer = new marked.Renderer();
  renderer.heading = ({ text, depth }) => {
    const id = text.replace(/\s+/g, "-");
    return `<h${depth} id="${id}">${text}</h${depth}>`;
  };

  // 코드 블록 처리 (Mermaid 포함)
  renderer.code = ({ text, lang }) => {
    if (lang === "mermaid") {
      return `<div data-type="mermaid"><pre class="language-mermaid">${text}</pre></div>`;
    }
    const escapedCode = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<pre><code class="language-${lang || "plaintext"}">${escapedCode}</code></pre>`;
  };

  return await marked(markdown, { renderer });
}

/**
 * 이전/다음 문서 찾기
 *
 * @param productId - 제품 ID
 * @param currentOrder - 현재 문서 순서
 * @returns 이전/다음 문서 정보
 */
async function getAdjacentDocuments(
  productId: string,
  currentOrder: number,
  currentId: string
) {
  const [prevDoc, nextDoc] = await Promise.all([
    // 이전 문서
    prisma.document.findFirst({
      where: {
        productId,
        isPublished: true,
        isFolder: false,
        OR: [
          { order: { lt: currentOrder } },
          { order: currentOrder, id: { lt: currentId } },
        ],
      },
      select: { title: true, slug: true },
      orderBy: [{ order: "desc" }, { id: "desc" }],
    }),
    // 다음 문서
    prisma.document.findFirst({
      where: {
        productId,
        isPublished: true,
        isFolder: false,
        OR: [
          { order: { gt: currentOrder } },
          { order: currentOrder, id: { gt: currentId } },
        ],
      },
      select: { title: true, slug: true },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    }),
  ]);

  return { prevDoc, nextDoc };
}

/**
 * 문서 상세 페이지 컴포넌트
 *
 * @param props - DocumentPageProps
 * @returns 문서 상세 페이지 또는 404
 */
export default async function DocumentPage({ params }: DocumentPageProps) {
  const { product: productSlug, slug: slugArray } = await params;

  // slug 배열을 문자열로 변환 (catch-all route)
  const slug = slugArray.join("/");

  // 제품 조회
  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: { id: true, name: true, slug: true },
  });

  if (!product) {
    notFound();
  }

  // 문서 조회 (slug는 productSlug/docSlug 형태로 저장됨)
  const fullSlug = `${productSlug}/${slug}`;
  const document = await prisma.document.findFirst({
    where: {
      slug: fullSlug,
      productId: product.id,
      isPublished: true,
      isFolder: false,
    },
    select: {
      id: true,
      title: true,
      content: true,
      slug: true,
      order: true,
      updatedAt: true,
      updater: {
        select: { name: true },
      },
    },
  });

  if (!document) {
    notFound();
  }

  // HTML 변환
  const htmlContent = await markdownToHtml(document.content);

  // 이전/다음 문서
  const { prevDoc, nextDoc } = await getAdjacentDocuments(
    product.id,
    document.order,
    document.id
  );

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      <div className="flex gap-4 max-w-6xl mx-auto px-1 lg:px-3 flex-1">
        {/* 메인 콘텐츠 */}
        <article className="flex-1 min-w-0 pb-20">
          {/* 문서 헤더 */}
          <header className="mb-8">
            <h1 className="text-3xl font-bold mb-2">{document.title}</h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>
                최종 수정: {document.updatedAt.toLocaleDateString("ko-KR")}
              </span>
            </div>
          </header>

          {/* 문서 본문 */}
          <DocumentViewer content={htmlContent} className="mb-12" />
        </article>

        {/* TOC 사이드바 */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-20 max-h-[calc(100vh-8rem)] overflow-auto scrollbar-hide">
            <TOC content={document.content} className="pl-4 border-l" />
          </div>
        </aside>
      </div>

      {/* 이전/다음 네비게이션 - 하단 고정 */}
      <nav className="sticky bottom-0 bg-background border-t border-border py-3 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          {prevDoc ? (
            <Link
              href={`/${prevDoc.slug}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
              <div className="text-left">
                <div className="text-xs">이전</div>
                <div className="font-medium">{prevDoc.title}</div>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {nextDoc ? (
            <Link
              href={`/${nextDoc.slug}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <div className="text-right">
                <div className="text-xs">다음</div>
                <div className="font-medium">{nextDoc.title}</div>
              </div>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <div />
          )}
        </div>
      </nav>
    </div>
  );
}

/**
 * 동적 메타데이터 생성
 */
export async function generateMetadata({ params }: DocumentPageProps) {
  const { product: productSlug, slug: slugArray } = await params;

  // slug 배열을 문자열로 변환 (catch-all route)
  const slug = slugArray.join("/");

  const product = await prisma.product.findUnique({
    where: { slug: productSlug },
    select: { id: true, name: true },
  });

  if (!product) {
    return { title: "문서를 찾을 수 없음" };
  }

  const fullSlug = `${productSlug}/${slug}`;
  const document = await prisma.document.findFirst({
    where: {
      slug: fullSlug,
      productId: product.id,
      isPublished: true,
    },
    select: { title: true, content: true },
  });

  if (!document) {
    return { title: "문서를 찾을 수 없음" };
  }

  // 첫 200자를 설명으로 사용
  const description = document.content
    .replace(/#{1,6}\s/g, "")
    .replace(/\*\*|__|`/g, "")
    .substring(0, 200);

  return {
    title: `${document.title} - ${product.name}`,
    description,
  };
}
