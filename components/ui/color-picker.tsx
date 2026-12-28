"use client"

import * as React from "react"
import * as ColorPickerPrimitive from "@ui-sdk/react/color-picker"
import { cn } from "@/lib/utils"

const THUMB =
  "size-5 rounded-full border-2 border-white bg-(--color-picker-color) shadow-[0_0_0_1px_rgb(22_24_29/0.45)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-work-blue"

/** Any colour: an area, a hue bar and the code. */
function ColorPicker({
  className,
  code,
  ...props
}: Omit<
  React.ComponentProps<typeof ColorPickerPrimitive.ColorPicker>,
  "children" | "format"
> & {
  code: string
}) {
  return (
    <ColorPickerPrimitive.ColorPicker
      format="hex"
      className={cn("grid gap-3", className)}
      {...props}
    >
      <ColorPickerPrimitive.ColorPickerArea className="relative h-36 w-full touch-none rounded-work [background:var(--color-area-background)]">
        <ColorPickerPrimitive.ColorPickerAreaThumb className={THUMB} />
      </ColorPickerPrimitive.ColorPickerArea>
      <ColorPickerPrimitive.ColorPickerSlider
        channel="hue"
        className="relative h-3 w-full touch-none rounded-full [background:var(--color-slider-background)]"
      >
        <ColorPickerPrimitive.ColorPickerSliderThumb
          className={cn(THUMB, "top-1/2")}
        />
      </ColorPickerPrimitive.ColorPickerSlider>
      <div className="flex items-center gap-2">
        <ColorPickerPrimitive.ColorPickerSwatch className="size-11 flex-none rounded-work border border-work-line bg-(--color-picker-color)" />
        <ColorPickerPrimitive.ColorPickerInput
          aria-label={code}
          autoComplete="off"
          spellCheck={false}
          className="h-11 w-full min-w-0 rounded-work border-0 bg-work-tile px-3 text-[15px] leading-5 font-semibold uppercase outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-work-blue)]"
        />
      </div>
    </ColorPickerPrimitive.ColorPicker>
  )
}

export { ColorPicker }
