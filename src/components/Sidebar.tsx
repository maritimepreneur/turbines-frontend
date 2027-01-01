"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect, useMemo } from "react";
import {
  LayoutGrid,
  TrendingUp,
  Briefcase,
  Handshake,
  Users,
  UserCircle,
  FolderKanban,
  FileText,
  CheckCircle,
  BarChart3,
  Settings,
  UsersRound,
  LogOut,
  Calendar,
  Clock,
  ChevronDown,
  ChevronRight,
  CalendarCheck,
  TextQuote,
  ShoppingCart,
  NotebookTabs,
  Menu,
  X,
  GraduationCap,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, hasPermission } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const searchParams = useSearchParams();
  const moduleFromQuery = searchParams.get("module");

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (!isMobileOpen) return;

    const scrollY = window.scrollY;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousWidth = document.body.style.width;
    document.body.classList.add("body-no-scroll");
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.body.classList.remove("body-no-scroll");
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollY);
    };
  }, [isMobileOpen]);

  const currentActiveModule = useMemo(() => {
    if (moduleFromQuery) return moduleFromQuery;
    if (pathname.startsWith("/bizdev")) return "bizdev";
    if (pathname.startsWith("/finance")) return "finance";
    if (pathname.startsWith("/operation")) return "operation";
    if (pathname.startsWith("/employee") || pathname === "/user-profile")
      return "employee";
    if (pathname.startsWith("/human-resources")) return "human-resources";
    if (pathname.startsWith("/training-course")) return "training-course";
    return null;
  }, [pathname, moduleFromQuery]);

  const visibleMenuItems = useMemo(() => {
    const role = user?.role.toUpperCase();
    if (role === "SCHOLARSHIP_APPLICANT") {
      return MENU_ITEMS.filter(
        (item) =>
          ["/training-course/dashboard", "/training-course/scholarships"].includes(
            item.href,
          ),
      );
    }
    if (role === "ADMIN") {
      const roleMenuItems = MENU_ITEMS.filter(
        (item) => item.href !== "/training-course/scholarships",
      );
      return currentActiveModule
        ? roleMenuItems.filter(
            (item) => item.module === "common" || item.module === currentActiveModule,
          )
        : roleMenuItems;
    }

    const modulePermission: Record<string, string[]> = {
      bizdev: ["bizdev.view", "bizdev.manage"],
      finance: ["finance.view", "finance.manage"],
      operation: ["operation.view", "operation.manage"],
      "human-resources": ["hr.view", "hr.manage", "users.approve", "roles.manage"],
      "training-course": ["training.view", "training.manage", "training.interview"],
      employee: ["employee.self"],
    };
    const roleMenuItems = MENU_ITEMS.filter(
      (item) =>
        item.module === "common" ||
        hasPermission(...(modulePermission[item.module] || [])),
    );
    if (currentActiveModule) {
      return roleMenuItems.filter(
        (item) =>
          item.module === "common" || item.module === currentActiveModule,
      );
    }
    if (pathname.startsWith("/training-course")) {
      return roleMenuItems.filter(
        (item) => item.module === "common" || item.module === "training-course",
      );
    }
    return roleMenuItems;
  }, [currentActiveModule, hasPermission, pathname, user?.role]);

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
        <button
          onClick={() => setIsMobileOpen(true)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100"
          aria-label="Open menu"
          aria-expanded={isMobileOpen}
          aria-controls="primary-sidebar"
        >
          <Menu size={22} />
        </button>
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
          <Image
            src="/logo_horizontal.jpeg"
            alt="Logo"
            width={32}
            height={20}
            className="h-auto w-8 shrink-0"
          />
          <h1 className="truncate text-lg font-bold italic text-slate-900">
            Turbines
          </h1>
        </Link>
      </div>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="primary-sidebar"
        className={`
          sidebar-fixed fixed left-0 top-0 z-50 flex h-dvh w-64 max-w-[calc(100vw-1rem)] flex-col overflow-hidden border-r border-slate-200 bg-white px-4 py-4 sm:px-6 sm:py-5
          transition-transform duration-300 ease-in-out
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Image
              src="/logo_horizontal.jpeg"
              alt="Logo"
              width={180}
              height={200}
              className="h-auto w-full max-w-[180px]"
            />
          </Link>
          {/* Close button (mobile only) */}
          <button
            onClick={() => setIsMobileOpen(false)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 lg:hidden"
            aria-label="Close menu"
            aria-expanded={isMobileOpen}
            aria-controls="primary-sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain text-sm text-slate-600">
          {visibleMenuItems.map((item) => (
            <MenuLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={
                pathname === item.href || pathname.startsWith(item.href + "/")
              }
              subMenu={item.subMenu}
              pathname={pathname}
              onNavigate={() => setIsMobileOpen(false)}
            />
          ))}
        </nav>

        <UserSection onNavigate={() => setIsMobileOpen(false)} />
      </aside>
    </>
  );
}

function MenuLink({
  href,
  label,
  icon,
  active,
  subMenu,
  pathname,
  onNavigate,
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  active: boolean;
  subMenu?: { label: string; href: string }[];
  pathname: string;
  onNavigate: () => void;
}) {
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);

  // Check if any submenu item is active
  const hasActiveSubMenu = subMenu
    ? subMenu.some((sub) => pathname === sub.href)
    : false;

  // Check if current path matches invoice pages
  const isInvoicePage =
    label === "Invoices" &&
    (pathname === "/finance/invoice" ||
      pathname === "/finance/pre-invoice" ||
      pathname === "/finance/canceled");

  const isParentActive = active || hasActiveSubMenu || isInvoicePage;

  const isOpen = manualOpen ?? hasActiveSubMenu;

  // If has submenu, render as expandable
  if (subMenu && subMenu.length > 0) {
    return (
      <div>
        <button
          onClick={() => setManualOpen(!isOpen)}
          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 transition
            ${isParentActive ? "bg-sky-100 text-sky-600 font-semibold" : "hover:bg-slate-100"}
          `}
        >
          <div className="flex min-w-0 items-center gap-3">
            {icon && <span className="shrink-0">{icon}</span>}
            <span className="break-words text-left">{label}</span>
          </div>
          {isOpen ? (
            <ChevronDown className="shrink-0" size={16} />
          ) : (
            <ChevronRight className="shrink-0" size={16} />
          )}
        </button>

        {/* Submenu */}
        {isOpen && (
          <div className="ml-6 mt-1 space-y-1">
            {subMenu.map((sub) => (
              <Link
                key={sub.href}
                href={sub.href}
                onClick={onNavigate}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition
                  ${
                    pathname === sub.href
                      ? "bg-sky-50 text-sky-600 font-medium"
                      : "text-slate-600 hover:bg-slate-50"
                  }
                `}
              >
                {sub.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Regular menu item without submenu
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 transition
        ${isParentActive ? "bg-sky-100 text-sky-600 font-semibold" : "hover:bg-slate-100"}
      `}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="break-words">{label}</span>
    </Link>
  );
}

const MENU_ITEMS = [
  // BIZDEV
  {
    label: "New Leads",
    href: "/bizdev/new-leads",
    icon: <TrendingUp size={18} />,
    module: "bizdev",
  },
  {
    label: "Pipelines",
    href: "/bizdev/pipelines",
    icon: <FolderKanban size={18} />,
    module: "bizdev",
  },
  {
    label: "Affiliation List",
    href: "/bizdev/partner-list",
    icon: <Handshake size={18} />,
    module: "bizdev",
  },

  {
    label: "Contact List",
    href: "/bizdev/contact-list",
    icon: <Users size={18} />,
    module: "bizdev",
  },
  {
    label: "Projects",
    href: "/bizdev/projects",
    icon: <Briefcase size={18} />,
    module: "bizdev",
  },
  {
    label: "Proposals",
    href: "/bizdev/proposals",
    icon: <FileText size={18} />,
    module: "bizdev",
  },
  {
    label: "Approvals",
    href: "/bizdev/approvals",
    icon: <CheckCircle size={18} />,
    module: "bizdev",
  },
  {
    label: "Agreements",
    href: "/bizdev/agreements",
    icon: <FileText size={18} />,
    module: "bizdev",
  },
  {
    label: "Documents",
    href: "/bizdev/documents",
    icon: <FileText size={18} />,
    module: "bizdev",
  },

  // FINANCE
  {
    label: "Quotation",
    href: "/finance/quotation",
    icon: <TextQuote size={18} />,
    module: "finance",
  },
  {
    label: "Purchase",
    href: "/finance/purchase",
    icon: <ShoppingCart size={18} />,
    module: "finance",
  },
  {
    label: "Invoice",
    href: "/finance/invoice",
    icon: <NotebookTabs size={18} />,
    module: "finance",
  },
  {
    label: "Reports",
    href: "/finance/reports",
    icon: <BarChart3 size={18} />,
    module: "finance",
  },
  {
    label: "Documents",
    href: "/finance/documents",
    icon: <FileText size={18} />,
    module: "finance",
  },

  // OPERATION
  {
    label: "Dashboard",
    href: "/operation/dashboard",
    icon: <LayoutGrid size={18} />,
    module: "operation",
  },
  {
    label: "Projects",
    href: "/operation/projects",
    icon: <Settings size={18} />,
    module: "operation",
  },
  {
    label: "Teams",
    href: "/operation/teams",
    icon: <UsersRound size={18} />,
    module: "operation",
  },
  {
    label: "Documents",
    href: "/operation/documents",
    icon: <FileText size={18} />,
    module: "operation",
  },

  // Employee Management
  {
    label: "Profile",
    href: "/employee/profile",
    icon: <UserCircle size={18} />,
    module: "employee",
  },
  {
    label: "Calendar",
    href: "/employee/calendar",
    icon: <Calendar size={18} />,
    module: "employee",
  },
  {
    label: "Attendance",
    href: "/employee/attendance/clock-in",
    icon: <Clock size={18} />,
    subMenu: [
      { label: "Clock In", href: "/employee/attendance/clock-in" },
      { label: "Clock Out", href: "/employee/attendance/clock-out" },
    ],
    module: "employee",
  },

  // Human Resources
  {
    label: "Attendance",
    href: "/human-resources/attendance",
    icon: <CalendarCheck size={18} />,
    module: "human-resources",
  },
  {
    label: "Employee List",
    href: "/human-resources/employee-list",
    icon: <UserCircle size={18} />,
    module: "human-resources",
  },
  {
    label: "User Approval",
    href: "/human-resources/user-approval",
    icon: <CheckCircle size={18} />,
    module: "human-resources",
  },
  {
    label: "Role & Akses",
    href: "/human-resources/role-management",
    icon: <Settings size={18} />,
    module: "human-resources",
  },

  // Training Course
  {
    label: "Dashboard",
    href: "/training-course/dashboard",
    icon: <GraduationCap size={18} />,
    module: "training-course",
  },
  {
    label: "Interview",
    href: "/training-course/interview",
    icon: <Users size={18} />,
    module: "training-course",
  },
  {
    label: "Scholarships",
    href: "/training-course/scholarships",
    icon: <FileText size={18} />,
    module: "training-course",
  },
  {
    label: "Specializations",
    href: "/training-course/specializations",
    icon: <GraduationCap size={18} />,
    module: "training-course",
  },
  {
    label: "Gform",
    href: "/training-course/gform",
    icon: <FileText size={18} />,
    module: "training-course",
  },
  {
    label: "Scholarships Type",
    href: "/training-course/scholarships-type",
    icon: <UsersRound size={18} />,
    module: "training-course",
  },
];

function UserSection({ onNavigate }: { onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState<{
    userId: number | null;
    src: string;
  } | null>(null);
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const genderAvatar =
    user?.gender === "FEMALE"
      ? "/avatar-female.png"
      : user?.gender === "MALE"
        ? "/avatar-male.png"
        : null;
  const hasFailed = (src: string) =>
    failedAvatar?.userId === (user?.id ?? null) && failedAvatar.src === src;
  const avatarSrc =
    user?.img_url && !hasFailed(user.img_url)
      ? user.img_url
      : genderAvatar && !hasFailed(genderAvatar)
        ? genderAvatar
        : null;

  const profileHref = useMemo(() => {
    const currentModule = pathname.startsWith("/bizdev")
      ? "bizdev"
      : pathname.startsWith("/finance")
        ? "finance"
        : pathname.startsWith("/operation")
          ? "operation"
          : pathname.startsWith("/employee")
            ? "employee"
            : pathname.startsWith("/human-resources")
              ? "human-resources"
              : pathname.startsWith("/training-course")
                ? "training-course"
                : "";
    return currentModule
      ? `/user-profile?module=${currentModule}`
      : "/user-profile";
  }, [pathname]);
  const roleLabel =
    user?.role === "SCHOLARSHIP_APPLICANT" ? "Pendaftar Beasiswa" : user?.role;

  return (
    <div className="relative border-t pt-4 mt-4 shrink-0">
      {/* Trigger */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 transition"
      >
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border-2 border-slate-200">
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              alt={`${user?.username ?? "User"} profile`}
              width={40}
              height={40}
              unoptimized
              onError={() =>
                setFailedAvatar({ userId: user?.id ?? null, src: avatarSrc })
              }
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
              <UserCircle size={26} strokeWidth={1.5} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-semibold text-gray-800">
            {user?.username}
          </p>
          <p className="truncate text-sm text-gray-500">{roleLabel}</p>
        </div>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute bottom-14 left-0 w-full bg-white border rounded-xl shadow-lg p-3 text-sm z-50">
          {/* User Info */}
          <div className="pb-2 border-b">
            <p className="truncate text-sm font-semibold text-gray-800">
              {user?.username}
            </p>
            <p className="truncate text-sm text-gray-500">{roleLabel}</p>
          </div>

          {/* Actions */}
          <div className="mt-2 space-y-1">
            {user?.role !== "SCHOLARSHIP_APPLICANT" && (
              <Link
                href={profileHref}
                onClick={() => {
                  setOpen(false);
                  onNavigate();
                }}
                className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-slate-100 transition"
              >
                <UserCircle size={16} className="text-black" />
                <span className="text-black">User Profile</span>
              </Link>
            )}
            <button
              onClick={() => {
                setOpen(false);
                onNavigate();
                void logout();
              }}
              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-red-600 hover:bg-red-50 transition"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
