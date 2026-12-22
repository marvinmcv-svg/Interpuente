import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Chunky, pressable buttons: bold uppercase label, solid bottom edge that
 * collapses on press. Use `buttonVariants` to style links the same way.
 */
const buttonVariants = cva(
  "press inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-2xl font-extrabold uppercase tracking-wide whitespace-nowrap outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]",
        secondary:
          "bg-secondary text-secondary-foreground [--press-shadow:var(--secondary-shadow)]",
        outline:
          "border-2 border-border bg-card text-foreground [--press-shadow:var(--border)] hover:bg-muted",
        destructive:
          "bg-destructive text-white dark:text-[#2b0709] [--press-shadow:var(--destructive-shadow)]",
        gold: "bg-xp text-[#4b3800] [--press-shadow:var(--xp-shadow)]",
        ghost:
          "shadow-none! text-secondary hover:bg-secondary-soft active:translate-y-0!",
        link: "shadow-none! normal-case tracking-normal text-secondary underline-offset-4 hover:underline active:translate-y-0!",
      },
      size: {
        default: "h-12 px-5 text-sm",
        sm: "h-10 px-4 text-xs",
        lg: "h-14 px-7 text-base",
        icon: "size-12",
        "icon-sm": "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
