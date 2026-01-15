/**
 * JWT 유틸리티 (Edge Runtime 호환)
 *
 * 미들웨어에서 사용할 수 있는 Edge-safe JWT 검증 함수
 * - jose 라이브러리 사용 (Edge Runtime 지원)
 * - NextAuth 세션 토큰 검증
 *
 * @see https://github.com/panva/jose
 */
import * as jose from "jose";

/**
 * JWT 토큰 페이로드 타입
 */
export interface JwtPayload {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * JWT 토큰을 검증하고 페이로드를 반환합니다.
 *
 * Edge Runtime에서 안전하게 사용 가능
 *
 * @param token - JWT 토큰 문자열
 * @param secret - 서명 검증용 시크릿 키
 * @returns 유효한 경우 페이로드, 아니면 null
 *
 * @example
 * const payload = await verifyJwtToken(token, process.env.NEXTAUTH_SECRET);
 * if (payload) {
 *   console.log(payload.email);
 * }
 */
export async function verifyJwtToken(
  token: string | null | undefined,
  secret: string
): Promise<JwtPayload | null> {
  // 빈 토큰 처리
  if (!token || token.trim() === "") {
    return null;
  }

  try {
    // 시크릿 키를 Uint8Array로 변환
    const secretKey = new TextEncoder().encode(secret);

    // JWT 검증 (jose 라이브러리)
    const { payload } = await jose.jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });

    // 페이로드 반환
    return payload as unknown as JwtPayload;
  } catch (error) {
    // 검증 실패 (만료, 잘못된 서명 등)
    if (process.env.NODE_ENV === "development") {
      console.log("[JWT_VERIFY_ERROR]", error);
    }
    return null;
  }
}

/**
 * 쿠키 문자열에서 NextAuth 세션 토큰을 추출합니다.
 *
 * NextAuth v5는 다음 쿠키명을 사용:
 * - authjs.session-token (HTTP)
 * - __Secure-authjs.session-token (HTTPS)
 *
 * @param cookieString - 쿠키 헤더 문자열
 * @returns 세션 토큰 또는 null
 *
 * @example
 * const cookies = request.headers.get("cookie");
 * const token = getTokenFromCookies(cookies);
 */
export function getTokenFromCookies(
  cookieString: string | null | undefined
): string | null {
  if (!cookieString) {
    return null;
  }

  // 쿠키 파싱
  const cookies = cookieString.split(";").reduce(
    (acc, cookie) => {
      const [key, value] = cookie.trim().split("=");
      if (key && value) {
        acc[key] = value;
      }
      return acc;
    },
    {} as Record<string, string>
  );

  // NextAuth v5 쿠키명으로 토큰 검색
  // HTTPS 환경: __Secure-authjs.session-token
  // HTTP 환경: authjs.session-token
  const tokenNames = [
    "__Secure-authjs.session-token",
    "authjs.session-token",
    // NextAuth 이전 버전 호환성
    "__Secure-next-auth.session-token",
    "next-auth.session-token",
  ];

  for (const name of tokenNames) {
    if (cookies[name]) {
      return cookies[name];
    }
  }

  return null;
}
