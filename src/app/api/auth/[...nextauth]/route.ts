/**
 * NextAuth API Route Handler
 *
 * /api/auth/* 경로의 모든 인증 요청 처리
 * - GET /api/auth/session - 세션 조회
 * - POST /api/auth/signin/credentials - 로그인
 * - GET /api/auth/signout - 로그아웃
 *
 * @see src/auth.ts - NextAuth 설정
 */
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
