"use client";

import Link from "next/link";
import { ArrowLeftRight, ChevronDown, LogOut, UserRound } from "lucide-react";
import type { Role } from "@prisma/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuHeader,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSignOut } from "@/components/layout/sign-out-button";
import { useTr } from "@/lib/i18n/locale-provider";
import type { NavArea } from "@/lib/nav-config";

export type HeaderUser = { name: string | null; email: string; image: string | null };

function initials(name: string | null, email: string) {
  const source = name?.trim() || email;
  return source.slice(0, 2).toUpperCase();
}

/** Account menu in the header — same in the student area and the admin panel. */
export function UserMenu({ user, role, area }: { user: HeaderUser; role: Role; area: NavArea }) {
  const tr = useTr();
  const { signOut, pending } = useSignOut();
  const staff = role === "ADMIN" || role === "TEACHER";
  const roleLabel =
    role === "ADMIN"
      ? "Admin"
      : role === "TEACHER"
        ? tr("Guru", "Teacher")
        : tr("Siswa", "Student");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tr("Menu akun", "Account menu")}
        className="hover:bg-muted focus-visible:ring-ring/50 flex items-center gap-2 rounded-full p-0.5 pr-1 outline-none focus-visible:ring-3 sm:rounded-lg sm:pr-2"
      >
        <Avatar size="sm">
          {user.image ? <AvatarImage src={user.image} alt="" /> : null}
          <AvatarFallback>{initials(user.name, user.email)}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:inline">
          {user.name ?? user.email}
        </span>
        <ChevronDown className="text-muted-foreground hidden h-4 w-4 sm:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuHeader>
          <p className="truncate text-sm font-medium">{user.name ?? user.email}</p>
          <p className="text-muted-foreground truncate text-xs">{user.email}</p>
          <span className="bg-muted text-muted-foreground mt-1.5 inline-block rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium">
            {roleLabel}
          </span>
        </DropdownMenuHeader>
        <DropdownMenuSeparator />
        <DropdownMenuLinkItem render={<Link href="/profil" />}>
          <UserRound aria-hidden />
          {tr("Profil & Langganan", "Profile & Subscription")}
        </DropdownMenuLinkItem>
        {staff ? (
          <DropdownMenuLinkItem render={<Link href={area === "admin" ? "/dashboard" : "/admin"} />}>
            <ArrowLeftRight aria-hidden />
            {area === "admin" ? tr("Area Siswa", "Student Area") : tr("Panel Admin", "Admin Panel")}
          </DropdownMenuLinkItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={signOut} disabled={pending}>
          <LogOut aria-hidden />
          {tr("Keluar", "Sign out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
