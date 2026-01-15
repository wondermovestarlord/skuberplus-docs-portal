"use client"

import * as CollapsiblePrimitive from "@radix-ui/react-collapsible"

/**
 * Collapsible 컴포넌트
 *
 * 접기/펼치기 가능한 콘텐츠 영역
 * Radix UI 기반
 *
 * @see https://ui.shadcn.com/docs/components/collapsible
 */
const Collapsible = CollapsiblePrimitive.Root

const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger

const CollapsibleContent = CollapsiblePrimitive.CollapsibleContent

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
