"use client"

import * as React from "react"
import * as NumberInputPrimitive from "@ui-sdk/react/number-input"
import { cn } from "@/lib/utils"

/** A number in a grey field, with a short prefix like X or RM and a unit behind it. Drag the prefix to change the number. */
function NumberInput({
  className,
  prefix,
  suffix,
  "aria-label": label,
  "aria-invalid": invalid,
  ...props
}: Omit<
  React.ComponentProps<typeof NumberInputPrimitive.NumberInput>,
  "children" | "prefix"
> & {
  "aria-label": string
  prefix?: React.ReactNode
  suffix?: React.ReactNode
}) {
  return (
    <NumberInputPrimitive.NumberInput
      className={cn("min-w-0", className)}
      {...props}
    >
      <NumberInputPrimitive.NumberInputGroup className="flex h-11 items-center rounded-work bg-work-tile text-[15px] leading-5 text-work-ink focus-within:shadow-[inset_0_0_0_2px_var(--color-work-blue)] has-aria-invalid:shadow-[inset_0_0_0_2px_var(--color-red)] data-disabled:opacity-45">
        {prefix && (
          <NumberInputPrimitive.NumberInputScrubArea
            aria-hidden="true"
            className="flex h-full flex-none cursor-ew-resize items-center pl-2.5 text-[14px] text-work-soft select-none"
          >
            {prefix}
          </NumberInputPrimitive.NumberInputScrubArea>
        )}
        <NumberInputPrimitive.NumberInputControl
          aria-label={label}
          aria-invalid={invalid}
          className="figures h-full w-full min-w-0 border-0 bg-transparent px-2.5 font-semibold outline-none"
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="flex-none pr-3 text-[14px] text-work-soft"
          >
            {suffix}
          </span>
        )}
      </NumberInputPrimitive.NumberInputGroup>
    </NumberInputPrimitive.NumberInput>
  )
}

export { NumberInput }
