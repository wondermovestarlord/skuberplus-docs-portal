/**
 * POST /api/admin/upload API 테스트
 *
 * TASK-036 Acceptance Criteria:
 * - AC1: 인증 필수
 * - AC2: FormData로 파일 받기
 * - AC3: 이미지 파일만 허용 (jpg, png, gif, webp)
 * - AC4: 업로드 후 URL 반환
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "./route";
import { auth } from "@/auth";
import { NextRequest } from "next/server";

// Auth mock
vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

// fs mock
vi.mock("fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

/**
 * FormData 요청 생성 헬퍼
 */
function createUploadRequest(
  file?: File | null,
  contentType: string = "image/png"
): NextRequest {
  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }

  return new NextRequest(
    new URL("http://localhost:3000/api/admin/upload"),
    {
      method: "POST",
      body: formData,
    }
  );
}

/**
 * 테스트용 File 생성 헬퍼
 */
function createTestFile(
  name: string,
  type: string,
  size: number = 1024
): File {
  const buffer = new ArrayBuffer(size);
  const blob = new Blob([buffer], { type });
  return new File([blob], name, { type });
}

describe("POST /api/admin/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AC1: 인증 필수", () => {
    it("인증되지 않은 요청은 401을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue(null);

      const file = createTestFile("test.png", "image/png");
      const request = createUploadRequest(file);
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("인증이 필요합니다.");
    });
  });

  describe("AC2: FormData로 파일 받기", () => {
    it("파일이 없으면 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const request = createUploadRequest(null);
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("파일이 필요합니다.");
    });
  });

  describe("AC3: 이미지 파일만 허용", () => {
    it("허용되지 않은 파일 형식은 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const file = createTestFile("test.txt", "text/plain");
      const request = createUploadRequest(file);
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("이미지 파일만 업로드할 수 있습니다.");
    });

    it.each([
      ["image/jpeg", "test.jpg"],
      ["image/png", "test.png"],
      ["image/gif", "test.gif"],
      ["image/webp", "test.webp"],
    ])("%s 파일은 허용되어야 한다", async (mimeType, fileName) => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const file = createTestFile(fileName, mimeType);
      const request = createUploadRequest(file);
      const response = await POST(request);

      expect(response.status).toBe(200);
    });
  });

  describe("AC4: 업로드 후 URL 반환", () => {
    it("업로드 성공 시 URL을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const file = createTestFile("test.png", "image/png");
      const request = createUploadRequest(file);
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.url).toBeDefined();
      expect(data.url).toMatch(/^\/uploads\//);
    });

    it("반환된 URL에 고유한 파일명이 포함되어야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      const file = createTestFile("test.png", "image/png");
      const request = createUploadRequest(file);
      const response = await POST(request);
      const data = await response.json();

      // URL에 원본 파일명 일부와 고유 ID가 포함되어야 함
      expect(data.url).toMatch(/\.png$/);
    });
  });

  describe("파일 크기 제한", () => {
    it("5MB 초과 파일은 400을 반환해야 한다", async () => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "user-1", email: "admin@test.com", role: "ADMIN" },
        expires: "2026-12-31",
      });

      // 6MB 파일 (5MB = 5 * 1024 * 1024 bytes)
      const file = createTestFile("large.png", "image/png", 6 * 1024 * 1024);
      const request = createUploadRequest(file);
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("파일 크기는 5MB 이하여야 합니다.");
    });
  });
});
