import * as React from "react"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center text-center no-underline select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-pending:cursor-wait [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "gap-[9px] rounded-paper bg-ink font-bold text-white hover:bg-red hover:text-white",
        red: "gap-[9px] rounded-paper bg-red font-bold text-white hover:bg-paper hover:text-ink",
        outline:
          "gap-[9px] rounded-paper border-2 border-ink font-bold text-ink hover:bg-ink hover:text-white",
        text: "gap-1.5 font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-red-deep hover:decoration-2",
        work: "gap-2 rounded-work bg-work-ink font-semibold text-white hover:bg-work-blue hover:text-white",
        "work-outline":
          "gap-2 rounded-work border border-work-edge bg-white font-semibold text-work-ink hover:border-work-ink hover:text-work-ink",
        "work-ghost":
          "gap-2 rounded-work font-semibold text-work-ink hover:bg-work-tile hover:text-work-ink aria-pressed:bg-work-pick aria-pressed:text-work-blue",
        bare: "",
      },
      size: {
        default: "min-h-13 px-6.5 py-3 text-[17px] leading-[26px]",
        sm: "min-h-11 px-4.5 py-2 text-[16px] leading-6",
        text: "min-h-11 min-w-11 text-[16px] leading-6",
        work: "min-h-11 px-4 py-2 text-[15px] leading-5",
        icon: "size-11",
        bare: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof ButtonPrimitive> &
  VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export type ButtonProps = React.ComponentProps<typeof Button>

export { Button, buttonVariants }
