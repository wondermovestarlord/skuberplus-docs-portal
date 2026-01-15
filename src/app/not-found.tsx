import { Button } from "@/components/ui/button";
import Link from "next/link";

/**
 * NotFound - 404 페이지
 *
 * 용도:
 * - 존재하지 않는 페이지 접근 시
 * - IP 차단 시 admin 존재 비노출을 위해 동일 페이지 표시
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-foreground">404</h1>
        <p className="mt-4 text-xl text-muted-foreground">
          페이지를 찾을 수 없습니다
        </p>
        <p className="mt-2 text-muted-foreground">
          요청하신 페이지가 존재하지 않거나 이동되었습니다.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">홈으로 돌아가기</Link>
        </Button>
      </div>
    </div>
  );
}
