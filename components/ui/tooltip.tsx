"use client"

import * as React from "react"
import * as TooltipPrimitive from "@ui-sdk/react/tooltip"

/** Shows the name of an icon button. The button keeps its own aria-label. */
function Tip({
  text,
  side = "bottom",
  children,
}: {
  text: string
  side?: React.ComponentProps<typeof TooltipPrimitive.TooltipContent>["side"]
  children: React.ReactElement
}) {
  return (
    <TooltipPrimitive.Tooltip type="label" delay={500}>
      <TooltipPrimitive.TooltipTrigger render={children} />
      <TooltipPrimitive.TooltipContent
        side={side}
        sideOffset={6}
        className="rounded-work bg-work-ink px-2.5 py-1.5 text-[13px] leading-[18px] font-semibold text-white transition-opacity duration-100 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:opacity-0"
      >
        {text}
      </TooltipPrimitive.TooltipContent>
    </TooltipPrimitive.Tooltip>
  )
}

export { Tip }
