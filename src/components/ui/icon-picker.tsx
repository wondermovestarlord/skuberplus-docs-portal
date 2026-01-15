/**
 * Icon Picker 컴포넌트
 *
 * 솔루션/제품에 사용할 Lucide 아이콘을 선택할 수 있는 드롭다운
 * 사용자가 직접 아이콘 텍스트를 입력하는 대신 미리 정의된 아이콘 중 선택
 */
"use client";

import * as React from "react";
import {
  Rocket,
  BarChart3,
  Zap,
  Package,
  FileText,
  Database,
  Cloud,
  Server,
  Monitor,
  Settings,
  Shield,
  Lock,
  Key,
  Users,
  Building,
  Globe,
  Network,
  Cpu,
  HardDrive,
  Layers,
  Box,
  Boxes,
  GitBranch,
  Code,
  Terminal,
  Activity,
  type LucideIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * 사용 가능한 아이콘 목록
 */
export const AVAILABLE_ICONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "rocket", label: "로켓", icon: Rocket },
  { value: "bar-chart-3", label: "차트", icon: BarChart3 },
  { value: "zap", label: "번개", icon: Zap },
  { value: "package", label: "패키지", icon: Package },
  { value: "file-text", label: "문서", icon: FileText },
  { value: "database", label: "데이터베이스", icon: Database },
  { value: "cloud", label: "클라우드", icon: Cloud },
  { value: "server", label: "서버", icon: Server },
  { value: "monitor", label: "모니터", icon: Monitor },
  { value: "settings", label: "설정", icon: Settings },
  { value: "shield", label: "보안", icon: Shield },
  { value: "lock", label: "잠금", icon: Lock },
  { value: "key", label: "키", icon: Key },
  { value: "users", label: "사용자", icon: Users },
  { value: "building", label: "빌딩", icon: Building },
  { value: "globe", label: "글로브", icon: Globe },
  { value: "network", label: "네트워크", icon: Network },
  { value: "cpu", label: "CPU", icon: Cpu },
  { value: "hard-drive", label: "하드드라이브", icon: HardDrive },
  { value: "layers", label: "레이어", icon: Layers },
  { value: "box", label: "박스", icon: Box },
  { value: "boxes", label: "박스들", icon: Boxes },
  { value: "git-branch", label: "Git 브랜치", icon: GitBranch },
  { value: "code", label: "코드", icon: Code },
  { value: "terminal", label: "터미널", icon: Terminal },
  { value: "activity", label: "활동", icon: Activity },
];

/**
 * 아이콘 value로 Icon 컴포넌트 반환
 */
export function getIconByValue(value: string | null, className: string = "h-4 w-4") {
  if (!value) return <Package className={className} />;

  const iconItem = AVAILABLE_ICONS.find((item) => item.value === value);
  if (!iconItem) return <Package className={className} />;

  const IconComponent = iconItem.icon;
  return <IconComponent className={className} />;
}

/**
 * Icon Picker Props
 */
interface IconPickerProps {
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Icon Picker 컴포넌트
 */
export function IconPicker({ value, onChange, placeholder = "아이콘 선택" }: IconPickerProps) {
  return (
    <Select value={value || ""} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder}>
          {value && (
            <div className="flex items-center gap-2">
              {getIconByValue(value)}
              <span>{AVAILABLE_ICONS.find((i) => i.value === value)?.label}</span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {AVAILABLE_ICONS.map((item) => {
          const IconComponent = item.icon;
          return (
            <SelectItem key={item.value} value={item.value}>
              <div className="flex items-center gap-2">
                <IconComponent className="h-4 w-4" />
                <span>{item.label}</span>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
