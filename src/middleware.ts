/**
 * Next.js 미들웨어 (Edge Runtime 호환)
 *
 * /admin/* 경로에 대한 IP 화이트리스트 및 인증 검증
 *
 * @see 03-architecture.md - 2.2.2 middleware.ts 구현
 * @see 02-prd.md - 3.2 기능 상세: F-043~F-045
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isIpAllowed, getClientIp } from "@/lib/ip-utils";

/**
 * 미들웨어 핸들러 (Edge Runtime)
 *
 * IP 화이트리스트 및 인증 검증
 *
 * @param request - Next.js 요청 객체
 * @returns NextResponse
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // /admin/* 경로에 IP 필터링 적용
  if (pathname.startsWith("/admin")) {
    const clientIp = getClientIp(request.headers);
    const ipAllowed = isIpAllowed(clientIp);

    if (!ipAllowed) {
      console.log(
        `[IP_BLOCKED] IP: ${clientIp}, Path: ${pathname}, Time: ${new Date().toISOString()}`
      );

      // 404 페이지로 rewrite (관리자 페이지 존재 비노출)
      const notFoundUrl = new URL("/not-found", request.url);
      return NextResponse.rewrite(notFoundUrl);
    }

    // /admin/login 페이지는 인증 체크 건너뛰기
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    // 세션 쿠키 확인 (간단한 체크)
    const sessionToken = request.cookies.get("authjs.session-token")
      || request.cookies.get("__Secure-authjs.session-token");

    if (!sessionToken) {
      // 세션이 없으면 로그인 페이지로 리다이렉트
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

/**
 * 미들웨어 적용 경로 설정
 *
 * - /admin/* : IP 필터링 + 인증 검증 대상
 * - /api/admin/* : 관리자 API 엔드포인트
 *
 * 제외 경로:
 * - /_next/* : Next.js 내부 리소스
 * - /api/auth/* : 인증 API (로그인/로그아웃)
 * - 정적 파일 (favicon, images 등)
 */
export const config = {
  matcher: [
    /*
     * 다음 경로를 제외한 모든 요청에 매칭:
     * - /_next/static (정적 파일)
     * - /_next/image (이미지 최적화 API)
     * - /favicon.ico, /sitemap.xml, /robots.txt (메타 파일)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
