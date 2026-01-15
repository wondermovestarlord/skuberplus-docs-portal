/**
 * JWT 유틸리티 테스트
 *
 * Edge Runtime 호환 JWT 검증 기능 테스트
 *
 * @see jwt-utils.ts
 */
import { describe, it, expect } from "vitest";
import * as jose from "jose";
import { verifyJwtToken, getTokenFromCookies } from "./jwt-utils";

describe("JWT 유틸리티", () => {
  const TEST_SECRET = "test-secret-at-least-32-characters-long";
  const secretKey = new TextEncoder().encode(TEST_SECRET);

  /**
   * 테스트용 JWT 토큰 생성
   */
  async function createTestToken(
    payload: Record<string, unknown>,
    expiresIn = "1h"
  ): Promise<string> {
    return await new jose.SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(secretKey);
  }

  describe("verifyJwtToken", () => {
    it("유효한 토큰 검증 성공", async () => {
      const payload = { id: "user-1", email: "test@test.com", role: "ADMIN" };
      const token = await createTestToken(payload);

      const result = await verifyJwtToken(token, TEST_SECRET);

      expect(result).not.toBeNull();
      expect(result?.id).toBe("user-1");
      expect(result?.email).toBe("test@test.com");
      expect(result?.role).toBe("ADMIN");
    });

    it("만료된 토큰 검증 실패", async () => {
      const payload = { id: "user-1", email: "test@test.com", role: "ADMIN" };
      // 1초 후 만료되는 토큰 생성 후 대기
      const token = await new jose.SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1s")
        .sign(secretKey);

      // 만료 대기
      await new Promise((resolve) => setTimeout(resolve, 1100));

      const result = await verifyJwtToken(token, TEST_SECRET);
      expect(result).toBeNull();
    });

    it("잘못된 서명 토큰 검증 실패", async () => {
      const payload = { id: "user-1", email: "test@test.com", role: "ADMIN" };
      // 다른 시크릿으로 서명
      const wrongSecret = new TextEncoder().encode("wrong-secret-key-12345678901234");
      const token = await new jose.SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(wrongSecret);

      const result = await verifyJwtToken(token, TEST_SECRET);
      expect(result).toBeNull();
    });

    it("빈 토큰 검증 실패", async () => {
      const result = await verifyJwtToken("", TEST_SECRET);
      expect(result).toBeNull();
    });

    it("null 토큰 검증 실패", async () => {
      const result = await verifyJwtToken(null, TEST_SECRET);
      expect(result).toBeNull();
    });

    it("undefined 토큰 검증 실패", async () => {
      const result = await verifyJwtToken(undefined, TEST_SECRET);
      expect(result).toBeNull();
    });

    it("잘못된 형식 토큰 검증 실패", async () => {
      const result = await verifyJwtToken("not-a-jwt-token", TEST_SECRET);
      expect(result).toBeNull();
    });
  });

  describe("getTokenFromCookies", () => {
    it("authjs.session-token 쿠키에서 토큰 추출", () => {
      const cookies = "authjs.session-token=abc123; other=value";
      const token = getTokenFromCookies(cookies);

      expect(token).toBe("abc123");
    });

    it("__Secure-authjs.session-token 쿠키에서 토큰 추출", () => {
      const cookies = "__Secure-authjs.session-token=xyz789";
      const token = getTokenFromCookies(cookies);

      expect(token).toBe("xyz789");
    });

    it("next-auth.session-token (레거시) 쿠키에서 토큰 추출", () => {
      const cookies = "next-auth.session-token=legacy123";
      const token = getTokenFromCookies(cookies);

      expect(token).toBe("legacy123");
    });

    it("__Secure- 접두사 우선순위", () => {
      // Secure 버전이 있으면 우선 사용
      const cookies =
        "__Secure-authjs.session-token=secure; authjs.session-token=insecure";
      const token = getTokenFromCookies(cookies);

      expect(token).toBe("secure");
    });

    it("쿠키 없을 때 null 반환", () => {
      const token = getTokenFromCookies("");
      expect(token).toBeNull();
    });

    it("null 입력 시 null 반환", () => {
      const token = getTokenFromCookies(null);
      expect(token).toBeNull();
    });

    it("세션 토큰 없을 때 null 반환", () => {
      const cookies = "other=value; something=else";
      const token = getTokenFromCookies(cookies);

      expect(token).toBeNull();
    });
  });
});
