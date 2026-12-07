"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      toastOptions={{
        classNames: {
          toast:
            "rounded-[12px] border border-border-default bg-surface-card text-ink-primary shadow-sm text-sm",
          title: "font-semibold text-ink-primary",
          description: "text-ink-secondary",
        },
      }}
      {...props}
    />
  );
}
