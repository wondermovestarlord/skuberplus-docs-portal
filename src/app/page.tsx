import { redirect } from "next/navigation";

/**
 * Root Page - 메인 페이지
 *
 * 공개 문서 포털의 메인 페이지로 리다이렉트
 *
 * @see 02-prd.md - 7.1 레이아웃 구조
 */
export default function Home() {
  // 메인 페이지는 (public) 그룹의 홈으로 리다이렉트
  redirect("/docs");
}
