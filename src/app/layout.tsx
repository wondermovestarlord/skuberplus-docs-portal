import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { MuiThemeProviderWrapper } from "@/components/providers/mui-theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * 루트 메타데이터 - Docs Portal
 */
export const metadata: Metadata = {
  title: "Docs Portal",
  description: "Internal documentation portal for Skuber+ solutions",
};

/**
 * RootLayout - 전체 애플리케이션의 루트 레이아웃
 *
 * 기능:
 * - ThemeProvider로 다크 모드 지원
 * - Geist 폰트 적용
 * - suppressHydrationWarning으로 next-themes 하이드레이션 경고 방지
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <MuiThemeProviderWrapper>
            {children}
          </MuiThemeProviderWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}
