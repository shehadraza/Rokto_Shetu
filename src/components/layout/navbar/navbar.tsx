
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import "./navbar.css";

type NavbarUser = {
  name: string;
  email?: string;
  avatar?: string;
  role?: string;
};

type NavbarProps = {
  user?: NavbarUser | null;
  onLogout?: () => void;
};

const navigation = [
  { label: "Home", href: "/" },
  { label: "Donation Requests", href: "/donation-requests" },
];

export default function Navbar({
  user,
  onLogout,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const sessionUser = session?.user as
    | {
        name?: string;
        email?: string;
        image?: string | null;
        role?: string;
      }
    | undefined;

  const activeUser: NavbarUser | null =
    user !== undefined
      ? user
      : sessionUser
        ? {
            name: sessionUser.name || "User",
            email: sessionUser.email,
            avatar: sessionUser.image || undefined,
            role: sessionUser.role,
          }
        : null;

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setProfileOpen(false);

    if (onLogout) {
      onLogout();
      return;
    }

    try {
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const initials = activeUser?.name
    ? activeUser.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase()
    : "";

  return (
    <header className="rs-header">
      <nav className="rs-navbar" aria-label="Main navigation">
        <Link
          href="/"
          className="rs-brand"
          aria-label="ROKTO-SETU home"
          onClick={() => setMenuOpen(false)}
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

        <div className="rs-desktop-nav">
          {navigation.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              className={`rs-nav-link ${
                isActive(item.href) ? "is-active" : ""
              }`}
            >
              <span>{item.label}</span>
              <span className="rs-nav-line" />
            </Link>
          ))}

          {activeUser && (
            <Link
              href="/funding"
              className={`rs-nav-link ${
                isActive("/funding") ? "is-active" : ""
              }`}
            >
              <span>Funding</span>
              <span className="rs-nav-line" />
            </Link>
          )}
        </div>

        <div className="rs-desktop-actions">
          {isPending && user === undefined ? (
            <span aria-hidden="true" />
          ) : !activeUser ? (
            <>
              <Link href="/login" className="rs-login-link">
                Login
              </Link>

              <Link href="/register" className="rs-register-button">
                <span>Become a Donor</span>
                <span className="rs-button-arrow">↗</span>
              </Link>
            </>
          ) : (
            <div className="rs-profile-wrap">
              <button
                type="button"
                className={`rs-profile-button ${
                  profileOpen ? "is-open" : ""
                }`}
                onClick={() => setProfileOpen((previous) => !previous)}
                aria-expanded={profileOpen}
                aria-label="Open user menu"
              >
                {activeUser.avatar ? (
                  <img
                    src={activeUser.avatar}
                    alt=""
                    className="rs-avatar"
                  />
                ) : (
                  <span className="rs-avatar rs-avatar-initials">
                    {initials}
                  </span>
                )}

                <span className="rs-profile-name">
                  {activeUser.name}
                </span>
                <span className="rs-chevron">⌄</span>
              </button>

              {profileOpen && (
                <div className="rs-profile-dropdown">
                  <div className="rs-dropdown-user">
                    <span className="rs-dropdown-name">
                      {activeUser.name}
                    </span>

                    {activeUser.email && (
                      <span className="rs-dropdown-email">
                        {activeUser.email}
                      </span>
                    )}
                  </div>

                  <Link
                    href="/dashboard"
                    className="rs-dropdown-link"
                  >
                    Dashboard <span>↗</span>
                  </Link>

                  <button
                    type="button"
                    className="rs-dropdown-logout"
                    onClick={handleLogout}
                  >
                    Logout <span>↗</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className={`rs-menu-toggle ${menuOpen ? "is-open" : ""}`}
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          <span />
          <span />
        </button>
      </nav>

      <div className={`rs-mobile-menu ${menuOpen ? "is-open" : ""}`}>
        <div className="rs-mobile-menu-inner">
          <span className="rs-mobile-label">NAVIGATION</span>

          {navigation.map((item, index) => (
            <Link
              href={item.href}
              key={item.href}
              className={`rs-mobile-link ${
                isActive(item.href) ? "is-active" : ""
              }`}
              style={{ "--menu-index": index } as React.CSSProperties}
              onClick={() => setMenuOpen(false)}
            >
              <span className="rs-mobile-number">
                0{index + 1}
              </span>
              <span>{item.label}</span>
              <span className="rs-mobile-arrow">↗</span>
            </Link>
          ))}

          {isPending && user === undefined ? null : activeUser ? (
            <>
              <Link
                href="/funding"
                className="rs-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                <span className="rs-mobile-number">03</span>
                <span>Funding</span>
                <span className="rs-mobile-arrow">↗</span>
              </Link>

              <Link
                href="/dashboard"
                className="rs-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                <span className="rs-mobile-number">04</span>
                <span>Dashboard</span>
                <span className="rs-mobile-arrow">↗</span>
              </Link>

              <button
                type="button"
                className="rs-mobile-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <div className="rs-mobile-actions">
              <Link
                href="/login"
                className="rs-mobile-login"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>

              <Link
                href="/register"
                className="rs-mobile-register"
                onClick={() => setMenuOpen(false)}
              >
                Become a Donor <span>↗</span>
              </Link>
            </div>
          )}

          <div className="rs-mobile-footer">
            <span>EVERY DROP CONNECTS A LIFE.</span>
            <span className="rs-mobile-footer-line" />
          </div>
        </div>
      </div>
    </header>
  );
}
