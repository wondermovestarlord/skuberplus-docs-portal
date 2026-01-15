"use client";

/**
 * MUI Theme Provider
 *
 * MUI 컴포넌트(특히 X Tree View)를 위한 테마 프로바이더
 * next-themes와 동기화하여 다크/라이트 테마 지원
 *
 * @see TASK-037 - MUI X Tree View 설치
 */
import * as React from "react";
import { useTheme } from "next-themes";
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

/**
 * MUI 다크 테마 정의
 * Tailwind CSS 다크 테마 색상과 일치하도록 설정
 */
const darkTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#3b82f6", // blue-500
    },
    background: {
      default: "#09090b", // zinc-950
      paper: "#18181b", // zinc-900
    },
    text: {
      primary: "#fafafa", // zinc-50
      secondary: "#a1a1aa", // zinc-400
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "transparent",
        },
      },
    },
  },
});

/**
 * MUI 라이트 테마 정의
 * Tailwind CSS 라이트 테마 색상과 일치하도록 설정
 */
const lightTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#2563eb", // blue-600
    },
    background: {
      default: "#ffffff",
      paper: "#f4f4f5", // zinc-100
    },
    text: {
      primary: "#09090b", // zinc-950
      secondary: "#71717a", // zinc-500
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "transparent",
        },
      },
    },
  },
});

/**
 * MuiThemeProviderWrapper Props
 */
interface MuiThemeProviderWrapperProps {
  children: React.ReactNode;
}

/**
 * MUI Theme Provider Wrapper
 *
 * next-themes의 테마와 동기화하여 MUI 컴포넌트에 적용
 *
 * @param children - 자식 컴포넌트
 * @returns MUI 테마가 적용된 컴포넌트
 */
export function MuiThemeProviderWrapper({
  children,
}: MuiThemeProviderWrapperProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // 클라이언트 마운트 대기 (hydration mismatch 방지)
  React.useEffect(() => {
    setMounted(true);
  }, []);

  // 마운트 전에는 다크 테마 기본값 사용
  const theme = mounted
    ? resolvedTheme === "light"
      ? lightTheme
      : darkTheme
    : darkTheme;

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </MuiThemeProvider>
  );
}
