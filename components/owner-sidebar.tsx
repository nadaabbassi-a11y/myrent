"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  Calendar,
  FileText,
  Home,
  MessageSquare,
  Settings,
  Users,
  Wallet,
  Building2,
} from "lucide-react";

const MAIN = [
  { href: "/landlord", label: "Accueil", icon: Home, exact: true },
  { href: "/landlord/listings", label: "Propriétés", icon: Building2 },
  { href: "/landlord/applications", label: "Locataires", icon: Users },
  { href: "/landlord/leases", label: "Locations", icon: FileText },
  { href: "/landlord/rent-management", label: "Finances", icon: Wallet },
  { href: "/landlord/visits", label: "Visites", icon: Calendar },
  { href: "/landlord/messages", label: "Messages", icon: MessageSquare },
] as const;

export function OwnerSidebar() {
  const pathname = usePathname();
  const { signOut } = useAuth();

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[250px] flex-col bg-[#102B36] text-white">
      <Link href="/landlord" className="flex items-center gap-2 px-5 h-16">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#087A55]">
          <Home className="h-4 w-4" aria-hidden />
        </span>
        <span className="text-base font-semibold tracking-tight">MyRent</span>
      </Link>
      <nav className="flex-1 px-3 py-2 space-y-1" aria-label="Navigation propriétaire">
        {MAIN.map((item) => {
          const active = "exact" in item ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 h-11 text-sm ${active ? "bg-[#087A55] text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-3 pb-4">
        <Link
          href="/landlord/profile"
          className={`flex items-center gap-3 rounded-lg px-3 h-11 text-sm ${pathname === "/landlord/profile" ? "bg-[#087A55] text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
        >
          <Settings className="h-4 w-4" aria-hidden />
          Paramètres
        </Link>
        <button type="button" onClick={() => signOut()} className="mt-1 flex h-11 w-full items-center px-3 text-sm text-white/80 hover:text-white">
          Se déconnecter
        </button>
      </div>
    </aside>
  );
}
