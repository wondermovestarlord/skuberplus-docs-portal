"use client";

/**
 * SearchInput 컴포넌트
 *
 * 헤더에 표시되는 검색 입력 필드
 * 클릭/포커스 시 검색 페이지로 이동하거나 검색 모달 표시
 *
 * @see 02-prd.md - F-030 키워드 검색
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * 검색 입력 컴포넌트
 *
 * 헤더에서 사용되는 검색창
 */
export function SearchInput() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  /**
   * 검색 실행
   */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative">
      <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder="문서 검색..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-48 pl-8 h-9 bg-muted/50 border-0 focus-visible:ring-1"
      />
    </form>
  );
}
