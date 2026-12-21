import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wide whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary-soft text-primary-shadow dark:text-primary",
        secondary: "bg-secondary-soft text-secondary-shadow dark:text-secondary",
        warning: "bg-[#fff1d6] text-[#a35c00] dark:bg-[#3a2a10] dark:text-[#ffb547]",
        destructive: "bg-destructive-soft text-destructive",
        outline: "border-2 border-border text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
