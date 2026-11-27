"use client";

import { Check, Info, Loader2, TriangleAlert, X } from "lucide-react";
import { Toaster as Sonner, ToasterProps } from "sonner";

const chip = "grid size-6 place-items-center rounded-full";
const glyph = "size-3.5";

const Toaster = (props: ToasterProps) => (
  <Sonner
    // The site has no dark palette, so "system" would put dark toasts on paper.
    theme="light"
    gap={10}
    icons={{
      success: (
        <span className={`${chip} bg-sumi text-paper`}>
          <Check className={glyph} strokeWidth={2.25} />
        </span>
      ),
      error: (
        <span className={`${chip} bg-shu text-paper`}>
          <X className={glyph} strokeWidth={2.25} />
        </span>
      ),
      warning: (
        <span className={`${chip} bg-paper-deep text-shu`}>
          <TriangleAlert className={glyph} strokeWidth={2} />
        </span>
      ),
      info: (
        <span className={`${chip} bg-ai text-paper`}>
          <Info className={glyph} strokeWidth={2} />
        </span>
      ),
      loading: (
        <span className={`${chip} bg-paper-deep text-sumi`}>
          <Loader2 className={`${glyph} animate-spin`} strokeWidth={2} />
        </span>
      ),
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast:
          "flex w-full items-start gap-3 rounded-md border border-sumi/14 bg-card py-3.5 pl-3.5 pr-4 font-body text-sumi shadow-[0_18px_40px_-20px_rgb(23_19_15/0.35)]",
        icon: "mt-px flex shrink-0",
        content: "flex min-w-0 flex-1 flex-col gap-1",
        title: "font-display text-[15.5px] leading-snug tracking-[-0.01em] text-sumi",
        description: "text-[13px] font-light leading-[1.6] text-sumi-soft break-words",
        error: "border-l-2 border-l-shu",
        actionButton: "ml-auto h-7 shrink-0 self-center rounded-full bg-sumi px-3.5 text-xs font-medium text-paper transition-colors hover:bg-shu",
        cancelButton: "h-7 shrink-0 self-center rounded-full px-3 text-xs text-sumi-soft hover:text-sumi",
      },
    }}
    {...props}
  />
);

export { Toaster };
