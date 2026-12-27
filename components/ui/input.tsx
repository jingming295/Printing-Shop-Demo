import * as React from "react"
import { Input as InputPrimitive } from "@ui-sdk/react/input"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const inputVariants = cva("w-full min-w-0 disabled:opacity-50", {
  variants: {
    variant: {
      default:
        "h-14 rounded-paper border-2 border-ink bg-field px-3.5 text-[18px] leading-[26px] font-bold text-ink placeholder:font-medium placeholder:text-ink/60 aria-invalid:border-red",
      work: "h-11 rounded-work border-0 bg-work-tile px-3 text-[15px] leading-5 font-semibold text-work-ink outline-none placeholder:font-normal placeholder:text-work-soft focus-visible:shadow-[inset_0_0_0_2px_var(--color-work-blue)] aria-invalid:shadow-[inset_0_0_0_2px_var(--color-red)]",
      bare: "",
    },
  },
  defaultVariants: { variant: "default" },
})

function Input({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof InputPrimitive> &
  VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      className={cn(inputVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Input }
