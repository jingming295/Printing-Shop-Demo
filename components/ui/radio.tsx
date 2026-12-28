"use client"

import * as React from "react"
import * as RadioPrimitive from "@ui-sdk/react/radio"
import { cn } from "@/lib/utils"

import { Icon } from "@/components/Icon"

const RadioGroup = RadioPrimitive.RadioGroup

/** One choice as a full row. `passed` fills the dot of a step that is already behind. */
function RadioRow({
  className,
  children,
  passed,
  ...props
}: Omit<React.ComponentProps<typeof RadioPrimitive.Radio>, "children"> & {
  children: React.ReactNode
  passed?: boolean
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 rounded-work px-2.5 text-[15px] leading-5 font-semibold select-none hover:bg-work-tile has-data-checked:bg-work-pick has-data-checked:text-work-blue",
        className
      )}
    >
      <RadioPrimitive.Radio
        data-passed={passed ? "" : undefined}
        className="grid size-5.5 flex-none place-items-center rounded-full border-2 border-work-off bg-white text-transparent data-checked:border-work-blue data-checked:bg-work-blue data-checked:text-white data-passed:border-work-blue data-passed:bg-work-blue data-passed:text-white"
        {...props}
      >
        <Icon name="check" size={14} weight={3.4} />
      </RadioPrimitive.Radio>
      {children}
    </label>
  )
}

export { RadioGroup, RadioRow }
