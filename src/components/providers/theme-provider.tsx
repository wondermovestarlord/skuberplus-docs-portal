"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * ThemeProvider - 다크/라이트 테마 전환을 위한 프로바이더
 *
 * 기능:
 * - 기본 테마: dark
 * - 시스템 설정 감지 (prefers-color-scheme)
 * - localStorage에 테마 설정 저장
 *
 * @see https://github.com/pacocoursey/next-themes
 */
export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
