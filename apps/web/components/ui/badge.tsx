import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-sky-700 text-white",
        secondary: "bg-slate-100 text-slate-700",
        success: "bg-emerald-100 text-emerald-700",
        warning: "bg-amber-100 text-amber-700",
        destructive: "bg-red-100 text-red-700",
        outline: "border border-slate-200 text-slate-700",
        applied: "bg-sky-100 text-sky-700",
        phone_screen: "bg-purple-100 text-purple-700",
        interview: "bg-violet-100 text-violet-700",
        technical: "bg-orange-100 text-orange-700",
        offer: "bg-emerald-100 text-emerald-700",
        rejected: "bg-red-100 text-red-700",
        withdrawn: "bg-slate-100 text-slate-600",
        accepted: "bg-green-100 text-green-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
