"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@ui-sdk/react/checkbox"
import { cn } from "@/lib/utils"

import { Icon } from "@/components/Icon"

/** A checkbox with its words. The label names it. It is on or off, never in between. */
function Checkbox({
  className,
  children,
  onCheckedChange,
  ...props
}: Omit<
  React.ComponentProps<typeof CheckboxPrimitive.Checkbox>,
  "children" | "onCheckedChange"
> & {
  children: React.ReactNode
  onCheckedChange?: (checked: boolean) => void
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2 text-[15px] leading-5 font-semibold select-none has-data-disabled:cursor-default has-data-disabled:opacity-45",
        className
      )}
    >
      <CheckboxPrimitive.Checkbox
        className="grid size-4.5 flex-none place-items-center rounded-[2px] border border-work-off bg-white text-white data-checked:border-work-blue data-checked:bg-work-blue"
        onCheckedChange={(checked) => onCheckedChange?.(checked === true)}
        {...props}
      >
        <CheckboxPrimitive.CheckboxIndicator>
          <Icon name="check" size={14} weight={3} />
        </CheckboxPrimitive.CheckboxIndicator>
      </CheckboxPrimitive.Checkbox>
      {children}
    </label>
  )
}

export { Checkbox }
