import { createElement, forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "border border-danger/40 text-danger hover:bg-danger/10",
        outline: "border border-line-strong text-foreground hover:border-foreground/40 hover:bg-surface-raised",
        secondary: "border border-line bg-surface-raised text-foreground hover:border-line-strong",
        ghost: "text-muted-foreground hover:bg-surface-raised hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Button = forwardRef(function Button(
  { asChild = false, className, size, type, variant, ...props },
  ref,
) {
  const Component = asChild ? Slot : "button";
  const buttonProps = asChild ? props : { ...props, type: type || "button" };

  return createElement(Component, {
    ...buttonProps,
    className: cn(buttonVariants({ className, size, variant })),
    ref,
  });
});

Button.displayName = "Button";

export { Button, buttonVariants };
