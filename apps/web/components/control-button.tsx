import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "ghost" | "danger";
};

export function ControlButton({ className, variant = "default", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded border px-4 text-sm font-medium transition",
        variant === "default" && "border-cyan-400/25 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/16",
        variant === "ghost" && "border-slate-700/80 bg-slate-950/30 text-slate-300 hover:border-slate-500 hover:text-white",
        variant === "danger" && "border-red-400/30 bg-red-500/10 text-red-100 hover:bg-red-500/16",
        className
      )}
      {...props}
    />
  );
}
