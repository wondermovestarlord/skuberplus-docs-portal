/**
 * Auth Layout - 인증 페이지 전용 레이아웃
 *
 * 로그인 페이지 등 인증이 필요 없는 페이지용
 * 사이드바/헤더 없이 렌더링
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
