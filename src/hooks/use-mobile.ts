import * as React from "react"

const MOBILE_BREAKPOINT = 768

/**
 * 모바일 디바이스 감지 훅
 *
 * SSR 안전하게 window 객체 접근
 *
 * @returns 모바일 여부 (SSR 시 false)
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  // SSR 시에는 false 반환 (hydration mismatch 방지)
  if (!mounted) return false

  return isMobile
}
