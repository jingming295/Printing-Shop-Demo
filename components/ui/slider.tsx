"use client"

import * as React from "react"
import * as SliderPrimitive from "@ui-sdk/react/slider"
import { cn } from "@/lib/utils"

/** With `middle`, the rest position is in the centre, so nothing is filled in. */
function Slider({
  className,
  middle,
  "aria-label": label,
  ...props
}: Omit<
  React.ComponentProps<typeof SliderPrimitive.Slider<number>>,
  "children"
> & { "aria-label": string; middle?: boolean }) {
  return (
    <SliderPrimitive.Slider
      className={cn("w-full data-disabled:opacity-45", className)}
      {...props}
    >
      <SliderPrimitive.SliderControl className="flex h-11 touch-none items-center px-2.5 select-none">
        <SliderPrimitive.SliderTrack className="relative h-1 w-full rounded-full bg-work-line">
          {middle ? (
            <span className="absolute -top-1 left-1/2 h-3 w-0.5 -translate-x-1/2 rounded-full bg-work-off" />
          ) : (
            <SliderPrimitive.SliderIndicator className="h-full rounded-full bg-work-blue" />
          )}
          <SliderPrimitive.SliderThumb
            aria-label={label}
            className="size-5 cursor-grab rounded-full border-2 border-work-blue bg-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-work-blue data-dragging:cursor-grabbing"
          />
        </SliderPrimitive.SliderTrack>
      </SliderPrimitive.SliderControl>
    </SliderPrimitive.Slider>
  )
}

export { Slider }
