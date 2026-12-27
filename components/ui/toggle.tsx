"use client"

import * as React from "react"
import {
  Toggle as TogglePrimitive,
  ToggleGroup as ToggleGroupPrimitive,
} from "@ui-sdk/react/toggle"
import { cn } from "@/lib/utils"

function Toggle({
  className,
  ...props
}: React.ComponentProps<typeof TogglePrimitive>) {
  return (
    <TogglePrimitive
      className={cn("cursor-pointer data-disabled:opacity-45", className)}
      {...props}
    />
  )
}

type OneOfProps = Omit<
  React.ComponentProps<typeof ToggleGroupPrimitive>,
  "value" | "defaultValue" | "onValueChange" | "multiple" | "deselectable"
> & {
  value: string
  onValueChange: (value: string) => void
}

/** A row of toggles where exactly one is on. */
function OneOf({ value, onValueChange, ...props }: OneOfProps) {
  return (
    <ToggleGroupPrimitive
      deselectable={false}
      value={[value]}
      onValueChange={([next]) => {
        if (next !== undefined) onValueChange(next)
      }}
      {...props}
    />
  )
}

export { OneOf, Toggle }
