/**
 * NextAuth v5 설정
 *
 * Credentials Provider를 사용한 이메일/비밀번호 인증
 * - JWT 세션 전략
 * - 사용자 역할(role) 정보 세션에 포함
 *
 * 주의: 이 파일은 API Route에서만 import됨
 *       미들웨어에서는 직접 사용하지 않음 (Edge Runtime 제약)
 *
 * @see 03-architecture.md - 2.3 보안 아키텍처
 * @see 02-prd.md - 3.2 기능 상세: F-040~F-042
 * @see src/types/next-auth.d.ts - 타입 확장
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

/**
 * NextAuth 설정 및 핸들러 내보내기
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  /**
   * 인증 Provider 설정
   *
   * Credentials: 이메일/비밀번호 기반 인증
   * authorize 함수는 서버에서만 실행되므로 여기서 Prisma를 동적 import
   */
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },

      /**
       * 인증 로직
       *
       * 이 함수는 서버(Node.js)에서만 실행되므로
       * Prisma와 bcrypt를 동적으로 import
       *
       * @param credentials - 로그인 폼에서 전달된 자격 증명
       * @returns 인증 성공 시 사용자 객체, 실패 시 null
       */
      async authorize(credentials) {
        // 입력 검증
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        // 동적 import (Edge Runtime에서 import 자체를 피하기 위함)
        const { default: prisma } = await import("@/lib/db");
        const bcrypt = await import("bcryptjs");

        // 사용자 조회
        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.password) {
          return null;
        }

        // 비밀번호 검증 (bcrypt)
        const isValid = await bcrypt.compare(password, user.password);

        if (!isValid) {
          return null;
        }

        // 인증 성공 - 사용자 정보 반환
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],

  /**
   * 세션 전략: JWT
   *
   * 서버 사이드에서 세션 스토리지 없이 토큰 기반 인증
   */
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24시간
  },

  /**
   * 페이지 커스터마이징
   */
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },

  /**
   * 콜백 함수
   */
  callbacks: {
    /**
     * JWT 토큰 생성/갱신 시 호출
     *
     * 사용자 ID와 역할을 토큰에 저장
     */
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },

    /**
     * 세션 조회 시 호출
     *
     * JWT 토큰의 정보를 세션으로 전달
     */
    session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },

  /**
   * 디버그 모드 (개발 환경에서만)
   */
  debug: process.env.NODE_ENV === "development",
});
