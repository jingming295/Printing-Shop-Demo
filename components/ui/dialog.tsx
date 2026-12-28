"use client"

import * as React from "react"
import * as DialogPrimitive from "@ui-sdk/react/dialog"
import { cn } from "@/lib/utils"

import { Icon } from "@/components/Icon"
import { Button } from "@/components/ui/button"

const Dialog = DialogPrimitive.Dialog
const DialogTrigger = DialogPrimitive.DialogTrigger

type Look = { look?: "paper" | "work" }

function DialogContent({
  className,
  look = "work",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogContent> & Look) {
  return (
    <>
      <DialogPrimitive.DialogBackdrop data-backdrop="" className="fixed inset-0 z-50 bg-black/45 duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards" />
      <DialogPrimitive.DialogContent
        className={cn(
          "fixed top-1/2 left-1/2 z-50 m-0 max-h-[calc(100dvh-32px)] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain border-0 outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards max-md:p-5",
          look === "paper"
            ? "rounded-paper bg-sheet p-7 text-ink shadow-sheet"
            : "work rounded-work bg-white p-6 text-[15px] leading-6 text-work-ink",
          className
        )}
        {...props}
      />
    </>
  )
}

function DialogTitle({
  className,
  look = "work",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogTitle> & Look) {
  return (
    <DialogPrimitive.DialogTitle
      className={cn(
        look === "paper"
          ? "text-[26px] leading-[33px]"
          : "font-sans text-[20px] leading-7 font-bold",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  look = "work",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogDescription> & Look) {
  return (
    <DialogPrimitive.DialogDescription
      className={cn(
        "text-pretty",
        look === "paper" ? "font-medium" : "text-work-soft",
        className
      )}
      {...props}
    />
  )
}

/** The cross in the corner. */
function DialogCross({
  className,
  "aria-label": label,
}: {
  className?: string
  "aria-label": string
}) {
  return (
    <DialogPrimitive.DialogClose
      aria-label={label}
      className={className}
      render={<Button variant="work-ghost" size="icon" />}
    >
      <Icon name="close" weight={2} />
    </DialogPrimitive.DialogClose>
  )
}

const DialogClose = DialogPrimitive.DialogClose

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogCross,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
}
