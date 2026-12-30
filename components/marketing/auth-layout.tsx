"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { IconChevronLeft } from "@/components/marketing/icons";

interface AuthLayoutProps {
  children: React.ReactNode;
  backLabel: string;
  backHref?: string;
}

export function AuthLayout({ children, backLabel, backHref = "/" }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7F8]">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-xl border border-[#E3E8EB] bg-white p-6 sm:p-8">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm text-[#64717B] hover:text-[#17212B] mb-6"
          >
            <IconChevronLeft className="h-4 w-4" />
            {backLabel}
          </Link>
          <div className="auth-frame">{children}</div>
        </div>
      </div>
    </div>
  );
}
