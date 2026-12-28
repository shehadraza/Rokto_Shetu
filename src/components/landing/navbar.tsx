
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Droplet, ArrowUpRight } from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Find Donors", href: "/search-donors" },
  { label: "Blood Requests", href: "/donation-requests" },
  { label: "About Us", href: "/about" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <nav className="navbar">
        <Link href="/" className="brand" aria-label="Rokto Setu home">
          <span className="brand-icon">
            <Droplet size={23} fill="currentColor" />
          </span>
          <span className="brand-name">
            ROKTO<span>-SETU</span>
            <small>EVERY DROP CONNECTS A LIFE</small>
          </span>
        </Link>

        <div className="nav-links">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          <Link href="/login" className="login-link">
            Log in
          </Link>
          <Link href="/register" className="nav-cta">
            Become a donor <ArrowUpRight size={16} />
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="mobile-nav">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setMenuOpen(false)}>
            Log in
          </Link>
          <Link
            href="/register"
            className="mobile-nav-cta"
            onClick={() => setMenuOpen(false)}
          >
            Become a donor <ArrowUpRight size={17} />
          </Link>
        </div>
      )}
    </header>
  );
}
