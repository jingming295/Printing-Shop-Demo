"use client"

import * as React from "react"
import * as AlertDialogPrimitive from "@ui-sdk/react/alert-dialog"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"

const AlertDialog = AlertDialogPrimitive.AlertDialog
const AlertDialogTrigger = AlertDialogPrimitive.AlertDialogTrigger

function AlertDialogContent({
  className,
  look = "paper",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogContent> & {
  look?: "paper" | "work"
}) {
  return (
    <>
      <AlertDialogPrimitive.AlertDialogBackdrop data-backdrop="" className="fixed inset-0 z-50 bg-black/45 duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards" />
      <AlertDialogPrimitive.AlertDialogContent
        className={cn(
          "fixed top-1/2 left-1/2 z-50 m-0 grid max-h-[calc(100dvh-32px)] w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 gap-6 overflow-y-auto border-0 p-7 outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards max-md:p-5",
          look === "paper"
            ? "rounded-paper bg-sheet text-ink shadow-sheet"
            : "work rounded-work border border-work-line bg-white text-work-ink",
          className
        )}
        {...props}
      />
    </>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn("grid gap-2", className)} {...props} />
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-wrap justify-end gap-3 max-xs:*:flex-1", className)}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTitle>) {
  return (
    <AlertDialogPrimitive.AlertDialogTitle
      className={cn("text-[26px] leading-[33px]", className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogDescription>) {
  return (
    <AlertDialogPrimitive.AlertDialogDescription
      className={cn("font-medium text-pretty", className)}
      {...props}
    />
  )
}

function AlertDialogClose({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <AlertDialogPrimitive.AlertDialogClose
      className={className}
      render={<Button variant={variant} size={size} />}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
}
