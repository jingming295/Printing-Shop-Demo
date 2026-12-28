"use client"

import * as React from "react"
import * as PopoverPrimitive from "@ui-sdk/react/popover"
import { cn } from "@/lib/utils"

function Popover({
  presentation = "auto",
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Popover>) {
  return <PopoverPrimitive.Popover presentation={presentation} {...props} />
}

const PopoverTrigger = PopoverPrimitive.PopoverTrigger
const PopoverClose = PopoverPrimitive.PopoverClose

function PopoverContent({
  className,
  sideOffset = 8,
  collisionPadding = 8,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverContent>) {
  return (
    <PopoverPrimitive.PopoverContent
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "work max-h-(--available-height) w-72 overflow-y-auto overscroll-contain rounded-work bg-white p-4 text-[15px] leading-5 text-work-ink shadow-panel transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 data-[presentation=sheet]:max-h-[75dvh] data-[presentation=sheet]:w-full data-[presentation=sheet]:rounded-t-drawer data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:pb-7 data-[presentation=sheet]:duration-200",
        className
      )}
      {...props}
    />
  )
}

function PopoverTitle({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverTitle>) {
  return (
    <PopoverPrimitive.PopoverTitle
      className={cn("font-sans text-[16px] leading-6 font-bold", className)}
      {...props}
    />
  )
}

export { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger }
