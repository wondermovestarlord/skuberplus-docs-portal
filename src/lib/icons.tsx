/**
 * 아이콘 유틸리티 (서버 컴포넌트 호환)
 *
 * 서버 컴포넌트에서 사용 가능한 아이콘 렌더링 함수
 * icon-picker.tsx의 AVAILABLE_ICONS와 동일한 매핑 사용
 *
 * @see src/components/ui/icon-picker.tsx - 클라이언트용 IconPicker
 */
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

/**
 * 아이콘 value와 컴포넌트 매핑
 */
const ICON_MAP: Record<string, LucideIcon> = {
  rocket: Rocket,
  "bar-chart-3": BarChart3,
  zap: Zap,
  package: Package,
  "file-text": FileText,
  database: Database,
  cloud: Cloud,
  server: Server,
  monitor: Monitor,
  settings: Settings,
  shield: Shield,
  lock: Lock,
  key: Key,
  users: Users,
  building: Building,
  globe: Globe,
  network: Network,
  cpu: Cpu,
  "hard-drive": HardDrive,
  layers: Layers,
  box: Box,
  boxes: Boxes,
  "git-branch": GitBranch,
  code: Code,
  terminal: Terminal,
  activity: Activity,
};

/**
 * 아이콘 value로 Icon 컴포넌트 반환 (서버 컴포넌트 호환)
 *
 * @param value - 아이콘 식별자 (예: "rocket", "database")
 * @param className - Tailwind CSS 클래스
 * @returns React 아이콘 엘리먼트
 */
export function getIconByValue(value: string | null, className: string = "h-4 w-4") {
  if (!value) {
    return <Package className={className} />;
  }

  const IconComponent = ICON_MAP[value];
  if (!IconComponent) {
    return <Package className={className} />;
  }

  return <IconComponent className={className} />;
}
