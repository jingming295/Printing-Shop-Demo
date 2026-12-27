"use client"

import * as React from "react"
import * as SelectPrimitive from "@ui-sdk/react/select"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

import { Icon } from "@/components/Icon"

function Select<T>({
  presentation = "auto",
  ...props
}: SelectPrimitive.SelectProps<T>) {
  return <SelectPrimitive.Select presentation={presentation} {...props} />
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectLabel>) {
  return (
    <SelectPrimitive.SelectLabel
      className={cn(
        "mb-1.5 block text-[16px] leading-[22px] font-bold",
        className
      )}
      {...props}
    />
  )
}

const triggerVariants = cva(
  "flex w-full min-w-0 items-center justify-between gap-2 text-left data-disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "h-14 rounded-paper border-2 border-ink bg-field px-3.5 text-[18px] leading-[26px] font-bold text-ink",
        work: "h-11 rounded-work bg-work-tile px-3 text-[15px] leading-5 font-semibold text-work-ink",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function SelectTrigger({
  className,
  variant,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectTrigger>, "children"> &
  VariantProps<typeof triggerVariants>) {
  return (
    <SelectPrimitive.SelectTrigger
      className={cn(triggerVariants({ variant, className }))}
      {...props}
    >
      <SelectPrimitive.SelectValue className="min-w-0 truncate" />
      <Icon name="down" size={20} weight={2.2} />
    </SelectPrimitive.SelectTrigger>
  )
}

function SelectContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectContent>) {
  return (
    <SelectPrimitive.SelectContent
      sideOffset={sideOffset}
      className={cn(
        "max-h-[min(24rem,var(--available-height))] w-(--anchor-width) min-w-44 overflow-y-auto overscroll-contain rounded-paper border border-hair bg-sheet p-1.5 text-ink shadow-sheet transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0 data-[presentation=sheet]:max-h-[70dvh] data-[presentation=sheet]:w-full data-[presentation=sheet]:rounded-t-drawer data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:border-x-0 data-[presentation=sheet]:border-b-0 data-[presentation=sheet]:pb-6 data-[presentation=sheet]:duration-200",
        className
      )}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectItem>, "children"> & {
  children?: React.ReactNode
}) {
  return (
    <SelectPrimitive.SelectItem
      className={cn(
        "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-paper px-2.5 py-1.5 text-[16px] leading-6 font-medium select-none data-disabled:opacity-50 data-highlighted:bg-ink data-highlighted:text-white data-selected:font-bold",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.SelectItemIndicator>
        <Icon name="check" size={18} weight={2.4} />
      </SelectPrimitive.SelectItemIndicator>
    </SelectPrimitive.SelectItem>
  )
}

export { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger }
