"use client"

import * as React from "react"
import * as FileInputPrimitive from "@ui-sdk/react/file-input"
import { cn } from "@/lib/utils"

const FileInput = FileInputPrimitive.FileInput
const FileInputTrigger = FileInputPrimitive.FileInputTrigger
const createFileInputController = FileInputPrimitive.createFileInputController

function FileInputDropzone({
  className,
  ...props
}: React.ComponentProps<typeof FileInputPrimitive.FileInputDropzone>) {
  return (
    <FileInputPrimitive.FileInputDropzone
      className={cn(
        "rounded-work border border-dashed border-work-off bg-work-tile text-center data-dragging:border-work-blue data-dragging:bg-work-pick data-drag-reject:border-red data-drag-reject:bg-white",
        className
      )}
      {...props}
    />
  )
}

export {
  createFileInputController,
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
}
