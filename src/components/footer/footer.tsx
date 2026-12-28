"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./footer.css";

const CONTACT_NUMBER = "01977176569";
const WHATSAPP_NUMBER = "8801977176569";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Search Donors", href: "/search-donors" },
  { label: "Funding", href: "/funding" },
];

const platformLinks = [
  { label: "Become a Donor", href: "/register" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Contact Us", href: "#contact" },
];

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [currentYear, setCurrentYear] = useState(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());

    const footer = footerRef.current;

    if (!footer) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );

    observer.observe(footer);

    return () => observer.disconnect();
  }, []);

  function handleBackToTop() {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  return (
    <footer
      className={`rs-footer ${isVisible ? "is-visible" : ""}`}
      ref={footerRef}
    >
      <div className="rs-footer-background-mark" aria-hidden="true">
        <span>RS</span>
      </div>

      <div className="rs-footer-container">
        <div className="rs-footer-top">
          <div className="rs-footer-brand-column rs-footer-reveal">
            <Link href="/" className="rs-footer-logo" aria-label="ROKTO-SETU home">
              <span className="rs-footer-logo-symbol" aria-hidden="true">
                <svg viewBox="0 0 48 58" fill="none">
                  <path
                    d="M24 3C24 3 7 23 7 36a17 17 0 0 0 34 0C41 23 24 3 24 3Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M17 35c0 5 3 8 7 9"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M24 18v13m-6.5-6.5h13"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>

              <span className="rs-footer-logo-text">
                <strong>ROKTO</strong>
                <span>SETU</span>
              </span>
            </Link>

            <h2>
              Every drop.
              <br />
              <em>Every connection.</em>
              <br />
              Every life.
            </h2>

            <p className="rs-footer-brand-description">
              Bringing donors and people in need closer through a community
              built on compassion, trust and the power of giving.
            </p>

            <div className="rs-footer-brand-note">
              <span className="rs-footer-live-dot" />
              <span>UNITED BY HUMANITY</span>
            </div>
          </div>

          <div className="rs-footer-links-column rs-footer-reveal">
            <span className="rs-footer-column-label">EXPLORE</span>
            <h3>Quick links</h3>

            <nav aria-label="Footer quick links">
              <ul>
                {quickLinks.map((link, index) => (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span className="rs-footer-link-number">
                        0{index + 1}
                      </span>
                      <span>{link.label}</span>
                      <span className="rs-footer-link-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="rs-footer-links-column rs-footer-reveal">
            <span className="rs-footer-column-label">GET INVOLVED</span>
            <h3>Be the reason</h3>

            <nav aria-label="Footer platform links">
              <ul>
                {platformLinks.map((link, index) => (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span className="rs-footer-link-number">
                        0{index + 5}
                      </span>
                      <span>{link.label}</span>
                      <span className="rs-footer-link-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="rs-footer-contact-column rs-footer-reveal">
            <span className="rs-footer-column-label">LET&apos;S CONNECT</span>
            <h3>We&apos;re one call away.</h3>

            <p>
              Need help or have a question? Reach out to the ROKTO-SETU team.
            </p>

            <a
              className="rs-footer-phone"
              href={`tel:+88${CONTACT_NUMBER}`}
            >
              <span className="rs-footer-phone-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M7.2 3.8 9.6 3.3l2.1 5-2.2 1.7a15 15 0 0 0 4.5 4.5l1.7-2.2 5 2.1-.5 2.4a3 3 0 0 1-3.2 2.4C9.7 18.5 5.5 14.3 4.8 7a3 3 0 0 1 2.4-3.2Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>

              <span>{CONTACT_NUMBER}</span>
              <span className="rs-footer-phone-arrow" aria-hidden="true">
                ↗
              </span>
            </a>

            <a
              className="rs-footer-whatsapp"
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Start a WhatsApp conversation
              <span aria-hidden="true">↗</span>
            </a>

            <div className="rs-footer-contact-note">
              <span>BASED ON A SIMPLE BELIEF</span>
              <strong>One donation can change a life.</strong>
            </div>
          </div>
        </div>

        <div className="rs-footer-cta rs-footer-reveal">
          <div className="rs-footer-cta-copy">
            <span>YOUR NEXT STEP COULD SAVE A LIFE</span>
            <h3>
              Someone out there
              <br />
              is waiting for a hero.
            </h3>
          </div>

          <Link href="/register" className="rs-footer-cta-button">
            <span>JOIN OUR DONOR COMMUNITY</span>
            <span aria-hidden="true">↗</span>
          </Link>

          <div className="rs-footer-cta-decoration" aria-hidden="true">
            <svg viewBox="0 0 100 120" fill="none">
              <path
                d="M50 5C50 5 12 49 12 76a38 38 0 0 0 76 0C88 49 50 5 50 5Z"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M50 43v34m-17-17h34"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="rs-footer-bottom">
          <p>
            © {currentYear} ROKTO-SETU. All rights reserved.
          </p>

          <p className="rs-footer-bottom-center">
            <span>MADE WITH PURPOSE</span>
            <span className="rs-footer-bottom-heart" aria-label="love">
              ♥
            </span>
            <span>IN BANGLADESH</span>
          </p>

          <button
            className="rs-footer-back-top"
            type="button"
            onClick={handleBackToTop}
            aria-label="Back to top"
          >
            BACK TO TOP
            <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}