"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Bookmark,
  Building2,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn, getDashboardPathForRole, getRoleLabel } from "@/lib/utils";
import type { Institution, Profile } from "@/types/database";
import { StudyHubLogo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ROLE_NAV_ITEMS,
  SEGMENT_LABELS,
  type NavItemConfig,
} from "@/components/dashboard/nav-config";

const ICONS: Record<NavItemConfig["iconName"], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  Megaphone,
  Receipt,
  ClipboardCheck,
  CalendarClock,
  CalendarDays,
  Settings,
  BookOpen,
  FileText,
  ClipboardList,
  MessageSquare,
  Bell,
  Bookmark,
  UserCircle,
  Building2,
};

interface DashboardShellProps {
  profile: Profile;
  institution: Institution | null;
  unreadNotifications?: number;
  children: React.ReactNode;
}

export function DashboardShell({
  profile,
  institution,
  unreadNotifications = 0,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = ROLE_NAV_ITEMS[profile.role];
  const segments = pathname.split("/").filter(Boolean);
  const baseHref = getDashboardPathForRole(profile.role);

  const notificationHref =
    profile.role === "student"
      ? "/student/notifications"
      : profile.role === "teacher"
        ? "/teacher/announcements"
        : profile.role === "institution_admin"
          ? "/admin/announcements"
          : "/owner";

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out");
    }
  }

  const initials = profile.full_name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function renderNavLinks(isMobile = false) {
    return (
      <nav className="flex-1 space-y-1 px-2.5 py-3 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = ICONS[item.iconName];
          const isExactRoot = item.href === baseHref;
          const active = isExactRoot
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-[#2563EB]"
                  : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]",
                collapsed && !isMobile && "justify-center px-2"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-[#2563EB]" : "text-[#64748B]"
                )}
              />
              {!collapsed || isMobile ? (
                <span className="truncate">{item.label}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200 shrink-0 sticky top-0 h-screen",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-[#E2E8F0] px-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          {collapsed ? (
            <Link
              href={baseHref}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white font-bold text-sm"
            >
              SH
            </Link>
          ) : (
            <StudyHubLogo
              href={baseHref}
              size="sm"
              subtitle={institution?.name || "Platform Console"}
            />
          )}
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-[#E2E8F0] p-2.5">
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer",
              collapsed && "justify-center px-2"
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white border-r border-[#E2E8F0] h-full shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
              <StudyHubLogo
                href={baseHref}
                size="sm"
                subtitle={institution?.name || "Platform Console"}
              />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC]"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#0F172A] hover:bg-[#F8FAFC]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm min-w-0 overflow-hidden"
            >
              {segments.map((seg, idx) => {
                const href = `/${segments.slice(0, idx + 1).join("/")}`;
                const isLast = idx === segments.length - 1;
                const label =
                  SEGMENT_LABELS[seg] ||
                  (seg.length > 20 ? "Details" : seg);
                return (
                  <span key={href} className="flex items-center gap-1.5 min-w-0">
                    {idx > 0 ? (
                      <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                    ) : null}
                    {isLast ? (
                      <span className="font-semibold text-[#0F172A] truncate">
                        {label}
                      </span>
                    ) : (
                      <Link
                        href={href}
                        className="text-[#64748B] hover:text-[#0F172A] truncate"
                      >
                        {label}
                      </Link>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {institution ? (
              <Badge
                variant="secondary"
                className="hidden sm:inline-flex max-w-[200px] truncate"
              >
                {institution.name}
              </Badge>
            ) : (
              <Badge variant="default" className="hidden sm:inline-flex">
                Platform Owner
              </Badge>
            )}

            <Link
              href={notificationHref}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              ) : null}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-left hover:bg-[#F8FAFC] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
                    {initials || "U"}
                  </span>
                  <span className="hidden sm:flex flex-col leading-tight">
                    <span className="text-xs font-semibold text-[#0F172A] max-w-[140px] truncate">
                      {profile.full_name}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {getRoleLabel(profile.role)}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="font-semibold text-[#0F172A] truncate">
                    {profile.full_name}
                  </p>
                  <p className="text-xs font-normal text-[#64748B] truncate">
                    {profile.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {profile.role === "student" ? (
                  <DropdownMenuItem asChild>
                    <Link href="/student/profile">
                      <UserCircle className="h-4 w-4 text-[#64748B]" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                {profile.role === "institution_admin" ? (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/settings">
                      <Settings className="h-4 w-4 text-[#64748B]" />
                      Institution Settings
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-red-600 focus:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
