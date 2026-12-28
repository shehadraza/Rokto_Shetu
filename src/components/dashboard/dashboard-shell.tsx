
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Droplet,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import "./dashboard-shell.css";

type DashboardUser = {
  name?: string;
  email?: string;
  image?: string | null;
  avatar?: string | null;
  role?: string;
  status?: string;
};

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
};

const commonNavigation: NavItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Profile",
    href: "/dashboard/profile",
    icon: Users,
  },
];

const donorNavigation: NavItem[] = [
  {
    label: "My Requests",
    href: "/dashboard/my-donation-requests",
    icon: HeartHandshake,
  },
  {
    label: "Create Request",
    href: "/dashboard/create-donation-request",
    icon: PlusCircle,
  },
  {
    label: "Funding",
    href: "/dashboard/funding",
    icon: Wallet,
  },
];

const adminNavigation: NavItem[] = [
  {
    label: "All Requests",
    href: "/dashboard/all-blood-donation-request",
    icon: Droplet,
  },
  {
    label: "User Management",
    href: "/dashboard/all-users",
    icon: Users,
  },
  {
    label: "Funding",
    href: "/dashboard/funding",
    icon: Wallet,
  },
];

const volunteerNavigation: NavItem[] = [
  {
    label: "All Requests",
    href: "/dashboard/all-blood-donation-request",
    icon: Droplet,
  },
  {
    label: "Funding",
    href: "/dashboard/funding",
    icon: Wallet,
  },
];

function getRoleNavigation(role: string): NavItem[] {
  if (role === "admin") {
    return adminNavigation;
  }

  if (role === "volunteer") {
    return volunteerNavigation;
  }

  return donorNavigation;
}

function getInitials(name?: string) {
  if (!name?.trim()) return "RS";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = session?.user as DashboardUser | undefined;
  const role = user?.role?.toLowerCase() || "donor";
  const displayName = user?.name || "ROKTO-SETU Member";
  const avatar = user?.image || user?.avatar || null;
  const status = user?.status?.toLowerCase() || "active";

  const navigation = [
    ...commonNavigation,
    ...getRoleNavigation(role),
  ];

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  if (isPending || !session || !user) {
    return (
      <main className="dashboard-loading">
        <div className="dashboard-loading-mark">
          <Droplet size={25} fill="currentColor" />
        </div>
        <p>Preparing your workspace...</p>
      </main>
    );
  }

  const isActiveLink = (href: string) => {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <main className="dashboard-root">
      <AnimatePresence>
        {mobileOpen && (
          <motion.button
            type="button"
            className="dashboard-mobile-backdrop"
            aria-label="Close navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={[
          "dashboard-sidebar",
          mobileOpen ? "dashboard-sidebar-mobile-open" : "",
          collapsed ? "dashboard-sidebar-collapsed" : "",
        ].join(" ")}
      >
       <div className="dashboard-brand-row">
  <Link
    href="/dashboard"
    className="rs-brand dashboard-brand"
    aria-label="ROKTO-SETU Dashboard"
  >
    <span className="rs-brand-mark" aria-hidden="true">
      <span className="rs-brand-line" />

      <span className="rs-brand-word">
        <span className="rs-brand-top">
          {"ROKTO".split("").map((letter, index) => (
            <span
              className="rs-brand-letter"
              style={{ "--letter-index": index } as React.CSSProperties}
              key={`${letter}-${index}`}
            >
              {letter}
            </span>
          ))}
        </span>

        <span className="rs-brand-bottom">
          <span className="rs-brand-dash" />
          <span className="rs-brand-setu">SETU</span>
          <span className="rs-brand-dash" />
        </span>
      </span>
    </span>
  </Link>

  <button
    type="button"
    className="dashboard-sidebar-toggle"
    onClick={() => {
      if (window.innerWidth <= 900) {
        setMobileOpen(false);
      } else {
        setCollapsed((value) => !value);
      }
    }}
    aria-label="Toggle sidebar"
  >
    {mobileOpen ? (
      <X size={19} />
    ) : collapsed ? (
      <PanelLeftOpen size={19} />
    ) : (
      <PanelLeftClose size={19} />
    )}
  </button>
</div>

        <div className="dashboard-sidebar-divider" />

        <div className="dashboard-workspace-label">
          {!collapsed && "WORKSPACE"}
        </div>

        <nav className="dashboard-navigation" aria-label="Dashboard navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`dashboard-nav-link ${
                  active ? "dashboard-nav-link-active" : ""
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboard-active-indicator"
                    className="dashboard-nav-indicator"
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 30,
                    }}
                  />
                )}

                <Icon size={19} strokeWidth={1.9} />

                {!collapsed && (
                  <span className="dashboard-nav-label">
                    {item.label}
                  </span>
                )}

                {!collapsed && active && (
                  <ArrowUpRight
                    size={15}
                    className="dashboard-nav-arrow"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="dashboard-sidebar-bottom">
            <div className="dashboard-support-card">
              <span className="dashboard-support-icon">
                <ShieldCheck size={19} />
              </span>

              <strong>A community that cares.</strong>

              <p>
                Every contribution brings someone closer to hope.
              </p>

              <Link href="/">
                Explore ROKTO-SETU
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        )}

        <div className="dashboard-sidebar-footer">
          <div className="dashboard-user-avatar">
            {avatar ? (
              <Image
                src={avatar}
                alt={displayName}
                width={40}
                height={40}
                unoptimized
              />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </div>

          {!collapsed && (
            <div className="dashboard-sidebar-user">
              <strong>{displayName}</strong>
              <span>{role}</span>
            </div>
          )}

          {!collapsed && (
            <button
              type="button"
              className="dashboard-logout-icon"
              title="Sign out"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              type="button"
              className="dashboard-mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="dashboard-topbar-eyebrow">
                ROKTO-SETU / WORKSPACE
              </p>
              <h1>
                {pathname === "/dashboard"
                  ? "Dashboard"
                  : navigation.find((item) => isActiveLink(item.href))
                      ?.label || "Workspace"}
              </h1>
            </div>
          </div>

          <div className="dashboard-topbar-actions">
            <div className="dashboard-status-pill">
              <span
                className={
                  status === "active"
                    ? "dashboard-status-dot"
                    : "dashboard-status-dot dashboard-status-dot-blocked"
                }
              />
              {status}
            </div>

            <button
              type="button"
              className="dashboard-icon-button"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="dashboard-profile-menu">
              <button
                type="button"
                className="dashboard-profile-trigger"
                onClick={() => setProfileOpen((value) => !value)}
                aria-expanded={profileOpen}
              >
                <span className="dashboard-topbar-avatar">
                  {avatar ? (
                    <Image
                      src={avatar}
                      alt={displayName}
                      width={36}
                      height={36}
                      unoptimized
                    />
                  ) : (
                    getInitials(displayName)
                  )}
                </span>

                <span className="dashboard-profile-trigger-name">
                  {displayName}
                </span>

                <ChevronDown size={16} />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    className="dashboard-profile-dropdown"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                  >
                    <div className="dashboard-dropdown-user">
                      <strong>{displayName}</strong>
                      <span>{user.email}</span>
                    </div>

                    <Link href="/dashboard/profile">
                      <Users size={16} />
                      My Profile
                    </Link>

                    <Link href="/">
                      <Activity size={16} />
                      Public Homepage
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                    >
                      <LogOut size={16} />
                      {loggingOut ? "Signing out..." : "Sign out"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {status === "blocked" && (
            <div className="dashboard-blocked-notice">
              <ShieldCheck size={19} />
              <div>
                <strong>Your account is currently blocked.</strong>
                <p>
                  You can view your dashboard, but restricted actions
                  are unavailable until an administrator restores
                  your account.
                </p>
              </div>
            </div>
          )}

          {children}
        </div>
      </section>
    </main>
  );
}
