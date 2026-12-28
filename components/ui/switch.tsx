"use client"

import * as React from "react"
import * as SwitchPrimitive from "@ui-sdk/react/switch"
import { cn } from "@/lib/utils"

/** On or off, at once. The track is 44 × 26, the area to press is taller. */
function Switch({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SwitchPrimitive.Switch>, "children"> & {
  "aria-label": string
}) {
  return (
    <SwitchPrimitive.Switch
      className={cn(
        "group/switch grid h-11 w-13 flex-none cursor-pointer place-items-center rounded-work data-disabled:opacity-45",
        className
      )}
      {...props}
    >
      <span className="block h-6.5 w-11 rounded-full bg-work-off p-[3px] transition-colors duration-150 group-data-checked/switch:bg-work-blue">
        <SwitchPrimitive.SwitchThumb className="block size-5 rounded-full bg-white transition-transform duration-150 data-checked:translate-x-4.5" />
      </span>
    </SwitchPrimitive.Switch>
  )
}

export { Switch }
