/**
 * IP 화이트리스트 유틸리티
 *
 * 관리자 페이지 접근 제어를 위한 IP 검증 기능
 * - 단일 IP 매칭 지원
 * - CIDR 표기법 지원 (예: 10.0.0.0/24)
 * - 환경변수 미설정 시 개발 편의를 위해 모든 IP 허용
 *
 * @see 02-prd.md - 3.2 기능 상세: F-043~F-045
 */

/**
 * 환경변수에서 허용된 IP 목록을 가져옵니다.
 *
 * @returns 허용된 IP/CIDR 배열 (설정되지 않은 경우 빈 배열)
 *
 * @example
 * // .env
 * // ADMIN_ALLOWED_IPS=192.168.1.100,10.0.0.0/24,::1
 */
export function getAllowedIps(): string[] {
  const envValue = process.env.ADMIN_ALLOWED_IPS;

  if (!envValue || envValue.trim() === "") {
    return [];
  }

  return envValue
    .split(",")
    .map((ip) => ip.trim())
    .filter((ip) => ip.length > 0);
}

/**
 * IPv4 주소를 32비트 정수로 변환합니다.
 *
 * @param ip - IPv4 주소 문자열 (예: "192.168.1.1")
 * @returns 32비트 정수 표현
 */
function ipv4ToNumber(ip: string): number {
  const parts = ip.split(".").map(Number);
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    parts[3]
  );
}

/**
 * IPv4 주소가 CIDR 범위에 포함되는지 확인합니다.
 *
 * @param ip - 검증할 IP 주소
 * @param cidr - CIDR 표기법 (예: "10.0.0.0/24")
 * @returns 범위 내 포함 여부
 */
function isIpv4InCidr(ip: string, cidr: string): boolean {
  const [network, prefixStr] = cidr.split("/");
  const prefix = parseInt(prefixStr, 10);

  if (isNaN(prefix) || prefix < 0 || prefix > 32) {
    return false;
  }

  const ipNum = ipv4ToNumber(ip);
  const networkNum = ipv4ToNumber(network);

  // 넷마스크 계산 (prefix가 0이면 모든 IP 허용)
  const mask = prefix === 0 ? 0 : ~((1 << (32 - prefix)) - 1) >>> 0;

  return (ipNum & mask) === (networkNum & mask);
}

/**
 * IPv6 주소를 정규화합니다 (축약 표현 확장).
 *
 * @param ip - IPv6 주소 문자열
 * @returns 정규화된 IPv6 주소 (8개 그룹)
 */
function normalizeIpv6(ip: string): string[] {
  // IPv4-mapped IPv6 처리 (::ffff:192.168.1.1)
  if (ip.includes(".")) {
    const lastColon = ip.lastIndexOf(":");
    const ipv4Part = ip.substring(lastColon + 1);
    const ipv6Part = ip.substring(0, lastColon);
    const ipv4Num = ipv4ToNumber(ipv4Part);
    const ipv4Hex1 = ((ipv4Num >> 16) & 0xffff).toString(16);
    const ipv4Hex2 = (ipv4Num & 0xffff).toString(16);
    ip = ipv6Part + ":" + ipv4Hex1 + ":" + ipv4Hex2;
  }

  // :: 확장
  if (ip.includes("::")) {
    const [left, right] = ip.split("::");
    const leftParts = left ? left.split(":") : [];
    const rightParts = right ? right.split(":") : [];
    const missing = 8 - leftParts.length - rightParts.length;
    const zeros = Array(missing).fill("0");
    return [...leftParts, ...zeros, ...rightParts];
  }

  return ip.split(":");
}

/**
 * IPv6 주소가 CIDR 범위에 포함되는지 확인합니다.
 *
 * @param ip - 검증할 IPv6 주소
 * @param cidr - CIDR 표기법 (예: "2001:db8::/32")
 * @returns 범위 내 포함 여부
 */
function isIpv6InCidr(ip: string, cidr: string): boolean {
  const [network, prefixStr] = cidr.split("/");
  const prefix = parseInt(prefixStr, 10);

  if (isNaN(prefix) || prefix < 0 || prefix > 128) {
    return false;
  }

  const ipParts = normalizeIpv6(ip);
  const networkParts = normalizeIpv6(network);

  // 16비트 단위로 비교
  let bitsRemaining = prefix;

  for (let i = 0; i < 8 && bitsRemaining > 0; i++) {
    const ipVal = parseInt(ipParts[i], 16) || 0;
    const netVal = parseInt(networkParts[i], 16) || 0;

    if (bitsRemaining >= 16) {
      if (ipVal !== netVal) return false;
      bitsRemaining -= 16;
    } else {
      const mask = ~((1 << (16 - bitsRemaining)) - 1) & 0xffff;
      if ((ipVal & mask) !== (netVal & mask)) return false;
      bitsRemaining = 0;
    }
  }

  return true;
}

/**
 * IP 주소가 IPv4 형식인지 확인합니다.
 *
 * @param ip - 검증할 IP 주소
 * @returns IPv4 여부
 */
function isIpv4(ip: string): boolean {
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  return ipv4Regex.test(ip);
}

/**
 * IP 주소가 IPv6 형식인지 확인합니다.
 *
 * @param ip - 검증할 IP 주소
 * @returns IPv6 여부
 */
function isIpv6(ip: string): boolean {
  return ip.includes(":") && !ip.includes(".");
}

/**
 * 주어진 IP가 특정 패턴과 일치하는지 확인합니다.
 *
 * @param clientIp - 클라이언트 IP 주소
 * @param pattern - 허용 패턴 (단일 IP 또는 CIDR)
 * @returns 일치 여부
 */
function matchesPattern(clientIp: string, pattern: string): boolean {
  // localhost 특수 처리
  if (
    (clientIp === "127.0.0.1" || clientIp === "::1") &&
    (pattern === "127.0.0.1" ||
      pattern === "::1" ||
      pattern === "localhost")
  ) {
    return true;
  }

  const hasCidr = pattern.includes("/");

  if (hasCidr) {
    // CIDR 매칭
    if (isIpv4(clientIp) && isIpv4(pattern.split("/")[0])) {
      return isIpv4InCidr(clientIp, pattern);
    }
    if (isIpv6(clientIp) && isIpv6(pattern.split("/")[0])) {
      return isIpv6InCidr(clientIp, pattern);
    }
  } else {
    // 정확한 IP 매칭
    return clientIp === pattern;
  }

  return false;
}

/**
 * 주어진 IP가 화이트리스트에 포함되는지 확인합니다.
 *
 * 환경변수 ADMIN_ALLOWED_IPS가 설정되지 않은 경우,
 * 개발 편의를 위해 모든 IP를 허용합니다.
 *
 * @param ip - 클라이언트 IP 주소
 * @returns 허용 여부
 *
 * @example
 * // .env: ADMIN_ALLOWED_IPS=192.168.1.0/24,10.0.0.1
 * isIpAllowed("192.168.1.100"); // true
 * isIpAllowed("192.168.2.1");   // false
 * isIpAllowed("10.0.0.1");      // true
 *
 * @example
 * // .env: ADMIN_ALLOWED_IPS (미설정)
 * isIpAllowed("any.ip.address"); // true (개발 모드)
 */
export function isIpAllowed(ip: string): boolean {
  const allowedIps = getAllowedIps();

  // 환경변수 미설정 → 모든 IP 허용 (개발 편의)
  if (allowedIps.length === 0) {
    return true;
  }

  // 화이트리스트 검증
  for (const pattern of allowedIps) {
    if (matchesPattern(ip, pattern)) {
      return true;
    }
  }

  return false;
}

/**
 * X-Forwarded-For 헤더에서 실제 클라이언트 IP를 추출합니다.
 *
 * 프록시/로드밸런서 환경에서 실제 클라이언트 IP를 얻기 위함
 *
 * @param headers - 요청 헤더 객체
 * @returns 클라이언트 IP 주소
 */
export function getClientIp(headers: Headers): string {
  // X-Forwarded-For: client, proxy1, proxy2
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0].trim();
    if (firstIp) {
      return firstIp;
    }
  }

  // X-Real-IP (nginx 등에서 설정)
  const realIp = headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  // 기본값 (직접 연결)
  return "127.0.0.1";
}
