import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker 배포를 위한 standalone 빌드
  output: "standalone",

  // 이미지 최적화 설정
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },

  // 실험적 기능
  experimental: {
    // 서버 액션 body 크기 제한 (이미지 업로드)
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
