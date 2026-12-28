"use client"

import * as React from "react"
import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea"
import { cn } from "@/lib/utils"

function Textarea({
  className,
  ...props
}: React.ComponentProps<typeof TextareaPrimitive>) {
  return (
    <TextareaPrimitive
      className={cn(
        "block w-full min-w-0 resize-none rounded-work border-0 bg-work-tile px-3 py-3 text-[16px] leading-6 text-work-ink outline-none placeholder:text-work-soft focus-visible:shadow-[inset_0_0_0_2px_var(--color-work-blue)] disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
