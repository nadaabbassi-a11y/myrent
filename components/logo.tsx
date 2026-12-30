"use client";

import { Home } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Logo({ className = "", showText = true, size = "md" }: LogoProps) {
  const box = size === "lg" ? "h-10 w-10" : size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <span className={cn("inline-flex items-center gap-2 text-[#17212B]", className)}>
      <span className={cn("flex items-center justify-center rounded-lg bg-[#087A55] text-white", box)} aria-hidden>
        <Home className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      </span>
      {showText ? <span className="text-base font-semibold tracking-tight">MyRent</span> : <span className="sr-only">MyRent</span>}
    </span>
  );
}
