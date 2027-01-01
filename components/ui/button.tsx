import { Slot } from "@radix-ui/react-slot"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { ComponentProps } from "react"

export function Button({
  asChild = false,
  variant = "solid",
  className,
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean
  variant?: "solid" | "outline" | "ink" | "ghost" | "danger"
}) {
  const Comp = asChild ? Slot : "button"
  return <Comp className={twMerge(clsx("btn", variant, className))} {...props} />
}
