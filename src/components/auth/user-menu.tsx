/**
 * 사용자 메뉴 컴포넌트
 *
 * 로그인된 사용자 드롭다운 메뉴
 * - 사용자 아바타 (이니셜)
 * - 비밀번호 변경
 * - 로그아웃 버튼
 *
 * @see src/components/auth/logout-button.tsx - 로그아웃 버튼
 */
"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoutButton } from "./logout-button";
import { ChevronDown, Key } from "lucide-react";

/**
 * 사용자 정보 타입
 */
interface UserMenuUser {
  /** 사용자 ID */
  id: string;
  /** 이메일 주소 */
  email: string;
  /** 사용자 이름 (선택) */
  name?: string | null;
  /** 사용자 역할 */
  role: "ADMIN" | "EDITOR" | "VIEWER";
}

/**
 * UserMenu Props
 */
interface UserMenuProps {
  /** 로그인된 사용자 정보 */
  user: UserMenuUser;
}

/**
 * 이름에서 이니셜 추출
 *
 * @param name - 사용자 이름
 * @param email - 이메일 (이름이 없을 때 사용)
 * @returns 1-2글자 이니셜
 */
function getInitials(name: string | null | undefined, email: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  }
  return email[0].toUpperCase();
}

/**
 * 사용자 메뉴 컴포넌트
 *
 * @param props - 컴포넌트 속성
 */
export function UserMenu({ user }: UserMenuProps) {
  const initials = getInitials(user.name, user.email);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /**
   * 비밀번호 변경 핸들러
   */
  const handlePasswordChange = async () => {
    setError(null);

    // 유효성 검사
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("모든 필드를 입력해주세요.");
      return;
    }

    if (newPassword.length < 8) {
      setError("새 비밀번호는 8자 이상이어야 합니다.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("새 비밀번호가 일치하지 않습니다.");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch("/api/admin/user/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "비밀번호 변경에 실패했습니다.");
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        setIsPasswordDialogOpen(false);
        resetForm();
      }, 1500);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 폼 초기화
   */
  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
    setSuccess(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden flex-col items-start text-left md:flex">
              {user.name && (
                <span className="text-sm font-medium">{user.name}</span>
              )}
              <span className="text-xs text-muted-foreground">{user.email}</span>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => setIsPasswordDialogOpen(true)}>
            <Key className="mr-2 h-4 w-4" />
            <span>비밀번호 변경</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <LogoutButton variant="ghost" className="w-full justify-start" />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 비밀번호 변경 다이얼로그 */}
      <Dialog
        open={isPasswordDialogOpen}
        onOpenChange={(open) => {
          setIsPasswordDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>비밀번호 변경</DialogTitle>
            <DialogDescription>
              현재 비밀번호를 확인하고 새 비밀번호를 입력해주세요.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">현재 비밀번호</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="현재 비밀번호 입력"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">새 비밀번호</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="새 비밀번호 입력 (8자 이상)"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">새 비밀번호 확인</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="새 비밀번호 다시 입력"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {success && (
              <p className="text-sm text-green-600">
                비밀번호가 성공적으로 변경되었습니다.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPasswordDialogOpen(false)}
            >
              취소
            </Button>
            <Button onClick={handlePasswordChange} disabled={isSubmitting}>
              {isSubmitting ? "변경 중..." : "변경"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
