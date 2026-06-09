import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "ghost" | "danger";
};

export function ControlButton({ className, variant = "default", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex h-10 max-w-full items-center justify-center gap-2 whitespace-nowrap rounded border px-4 text-sm font-medium transition",
        variant === "default" && "border-accent-400/25 bg-accent-400/10 text-accent-100 hover:bg-accent-400/16",
        variant === "ghost" && "border-slate-700/80 bg-slate-950/30 text-slate-300 hover:border-slate-500 hover:text-slate-100",
        variant === "danger" && "border-danger-400/30 bg-danger-500/10 text-danger-100 hover:bg-danger-500/16",
        className
      )}
      {...props}
    />
  );
}
