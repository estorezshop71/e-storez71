import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-[8px] border border-border-default bg-surface-card px-3.5 py-2.5 text-base text-ink-primary placeholder:text-ink-secondary/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:border-brand-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-ink-secondary aria-[invalid=true]:border-status-error aria-[invalid=true]:focus-visible:ring-status-error",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
