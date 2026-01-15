/**
 * IP 유틸리티 테스트
 *
 * @see ip-utils.ts
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { isIpAllowed, getAllowedIps, getClientIp } from "./ip-utils";

describe("IP 유틸리티", () => {
  // 환경변수 백업
  const originalEnv = process.env.ADMIN_ALLOWED_IPS;

  beforeEach(() => {
    delete process.env.ADMIN_ALLOWED_IPS;
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.ADMIN_ALLOWED_IPS = originalEnv;
    } else {
      delete process.env.ADMIN_ALLOWED_IPS;
    }
  });

  describe("getAllowedIps", () => {
    it("환경변수 미설정 시 빈 배열 반환", () => {
      expect(getAllowedIps()).toEqual([]);
    });

    it("단일 IP 파싱", () => {
      process.env.ADMIN_ALLOWED_IPS = "192.168.1.100";
      expect(getAllowedIps()).toEqual(["192.168.1.100"]);
    });

    it("콤마로 구분된 다중 IP 파싱", () => {
      process.env.ADMIN_ALLOWED_IPS = "192.168.1.100,10.0.0.1,::1";
      expect(getAllowedIps()).toEqual(["192.168.1.100", "10.0.0.1", "::1"]);
    });

    it("공백 트림 처리", () => {
      process.env.ADMIN_ALLOWED_IPS = " 192.168.1.100 , 10.0.0.1 ";
      expect(getAllowedIps()).toEqual(["192.168.1.100", "10.0.0.1"]);
    });

    it("빈 문자열 필터링", () => {
      process.env.ADMIN_ALLOWED_IPS = "192.168.1.100,,10.0.0.1";
      expect(getAllowedIps()).toEqual(["192.168.1.100", "10.0.0.1"]);
    });
  });

  describe("isIpAllowed - 환경변수 미설정 (개발 모드)", () => {
    it("환경변수 미설정 시 모든 IP 허용", () => {
      expect(isIpAllowed("192.168.1.100")).toBe(true);
      expect(isIpAllowed("10.0.0.1")).toBe(true);
      expect(isIpAllowed("::1")).toBe(true);
    });
  });

  describe("isIpAllowed - 단일 IP 매칭", () => {
    beforeEach(() => {
      process.env.ADMIN_ALLOWED_IPS = "192.168.1.100,10.0.0.1";
    });

    it("허용된 IP는 true 반환", () => {
      expect(isIpAllowed("192.168.1.100")).toBe(true);
      expect(isIpAllowed("10.0.0.1")).toBe(true);
    });

    it("허용되지 않은 IP는 false 반환", () => {
      expect(isIpAllowed("192.168.1.101")).toBe(false);
      expect(isIpAllowed("10.0.0.2")).toBe(false);
    });
  });

  describe("isIpAllowed - CIDR 표기법 (IPv4)", () => {
    beforeEach(() => {
      process.env.ADMIN_ALLOWED_IPS = "10.0.0.0/24,192.168.100.0/16";
    });

    it("/24 범위 내 IP 허용", () => {
      expect(isIpAllowed("10.0.0.1")).toBe(true);
      expect(isIpAllowed("10.0.0.100")).toBe(true);
      expect(isIpAllowed("10.0.0.255")).toBe(true);
    });

    it("/24 범위 외 IP 차단", () => {
      expect(isIpAllowed("10.0.1.1")).toBe(false);
      expect(isIpAllowed("10.1.0.1")).toBe(false);
    });

    it("/16 범위 내 IP 허용", () => {
      expect(isIpAllowed("192.168.0.1")).toBe(true);
      expect(isIpAllowed("192.168.100.50")).toBe(true);
      expect(isIpAllowed("192.168.255.255")).toBe(true);
    });

    it("/16 범위 외 IP 차단", () => {
      expect(isIpAllowed("192.167.1.1")).toBe(false);
      expect(isIpAllowed("192.169.1.1")).toBe(false);
    });
  });

  describe("isIpAllowed - localhost 특수 처리", () => {
    beforeEach(() => {
      process.env.ADMIN_ALLOWED_IPS = "localhost";
    });

    it("127.0.0.1 허용", () => {
      expect(isIpAllowed("127.0.0.1")).toBe(true);
    });

    it("::1 (IPv6 localhost) 허용", () => {
      expect(isIpAllowed("::1")).toBe(true);
    });
  });

  describe("isIpAllowed - IPv6", () => {
    beforeEach(() => {
      process.env.ADMIN_ALLOWED_IPS = "::1,2001:db8::1";
    });

    it("정확한 IPv6 매칭", () => {
      expect(isIpAllowed("::1")).toBe(true);
      expect(isIpAllowed("2001:db8::1")).toBe(true);
    });

    it("다른 IPv6 차단", () => {
      expect(isIpAllowed("2001:db8::2")).toBe(false);
    });
  });

  describe("isIpAllowed - IPv6 CIDR", () => {
    beforeEach(() => {
      process.env.ADMIN_ALLOWED_IPS = "2001:db8::/32";
    });

    it("/32 범위 내 IPv6 허용", () => {
      expect(isIpAllowed("2001:db8::1")).toBe(true);
      expect(isIpAllowed("2001:db8:0:0:0:0:0:1")).toBe(true);
      expect(isIpAllowed("2001:db8:ffff::1")).toBe(true);
    });

    it("/32 범위 외 IPv6 차단", () => {
      expect(isIpAllowed("2001:db9::1")).toBe(false);
    });
  });

  describe("getClientIp", () => {
    it("X-Forwarded-For 헤더에서 첫 번째 IP 추출", () => {
      const headers = new Headers();
      headers.set("x-forwarded-for", "203.0.113.1, 10.0.0.1, 127.0.0.1");
      expect(getClientIp(headers)).toBe("203.0.113.1");
    });

    it("X-Real-IP 헤더 사용 (X-Forwarded-For 없을 때)", () => {
      const headers = new Headers();
      headers.set("x-real-ip", "203.0.113.2");
      expect(getClientIp(headers)).toBe("203.0.113.2");
    });

    it("헤더 없을 때 기본값 반환", () => {
      const headers = new Headers();
      expect(getClientIp(headers)).toBe("127.0.0.1");
    });

    it("X-Forwarded-For 우선 (둘 다 있을 때)", () => {
      const headers = new Headers();
      headers.set("x-forwarded-for", "203.0.113.1");
      headers.set("x-real-ip", "203.0.113.2");
      expect(getClientIp(headers)).toBe("203.0.113.1");
    });
  });
});
