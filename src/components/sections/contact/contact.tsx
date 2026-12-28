
"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import "./contact.css";

const CONTACT_NUMBER = "01977176569";
const WHATSAPP_NUMBER = "8801977176569";

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [formStatus, setFormStatus] = useState("");

  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    const whatsappMessage = [
      "Hello ROKTO-SETU Team!",
      "",
      "I would like to contact you.",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      "",
      "Message:",
      message,
    ].join("\n");

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappMessage,
    )}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");

    setFormStatus(
      "WhatsApp is opening with your message. Review it there and press Send.",
    );
  }

  return (
    <section
      className={`rs-contact ${isVisible ? "is-visible" : ""}`}
      id="contact"
      ref={sectionRef}
    >
      <div className="rs-contact-orbit rs-contact-orbit-one" aria-hidden="true" />
      <div className="rs-contact-orbit rs-contact-orbit-two" aria-hidden="true" />

      <div className="rs-contact-container">
        <div className="rs-contact-heading rs-reveal">
          <div className="rs-contact-eyebrow">
            <span />
            WE ARE HERE TO HELP
            <span className="rs-contact-eyebrow-line" />
          </div>

          <h2>
            Every connection
            <br />
            <em>begins with a conversation.</em>
          </h2>

          <p>
            Have a question about blood donation or need assistance?
            Reach out to the ROKTO-SETU team. Together, we can make
            every connection meaningful.
          </p>
        </div>

        <div className="rs-contact-grid">
          <div className="rs-contact-info rs-reveal rs-reveal-left">
            <div className="rs-contact-info-decoration" aria-hidden="true">
              <span>RS</span>
            </div>

            <div className="rs-contact-info-top">
              <span className="rs-contact-label">
                <span className="rs-contact-label-dot" />
                GET IN TOUCH
              </span>

              <h3>
                Let&apos;s make
                <br />
                a difference,
                <br />
                <em>together.</em>
              </h3>

              <p>
                A small conversation can lead to a life-changing connection.
                We are here to help you become part of that journey.
              </p>
            </div>

            <div className="rs-contact-details">
              <a
                className="rs-contact-detail"
                href={`tel:+88${CONTACT_NUMBER}`}
              >
                <span className="rs-contact-detail-icon" aria-hidden="true">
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

                <span className="rs-contact-detail-content">
                  <span>CALL OUR TEAM</span>
                  <strong>{CONTACT_NUMBER}</strong>
                  <small>Tap to call us directly</small>
                </span>

                <span className="rs-contact-detail-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>

              <a
                className="rs-contact-detail"
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="rs-contact-detail-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.6Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 8.5c.3 2 2 3.8 4.2 4.5l1.2-1 2 1-.3 1.5c-.2.7-.8 1-1.5.9-3.5-.6-6.5-3.6-7-7.1-.1-.7.2-1.3.9-1.5l1.5-.3 1 2-1 1Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>

                <span className="rs-contact-detail-content">
                  <span>WHATSAPP US</span>
                  <strong>Start a conversation</strong>
                  <small>Message our team directly</small>
                </span>

                <span className="rs-contact-detail-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>

            <div className="rs-contact-info-bottom">
              <div>
                <span className="rs-contact-bottom-brand">ROKTO-SETU</span>
                <span className="rs-contact-bottom-tagline">
                  EVERY DROP CONNECTS A LIFE.
                </span>
              </div>

              <span className="rs-contact-bottom-mark">01 / 02</span>
            </div>
          </div>

          <div className="rs-contact-form-wrap rs-reveal rs-reveal-right">
            <div className="rs-contact-form-heading">
              <span className="rs-contact-label">
                <span className="rs-contact-label-dot" />
                SEND A MESSAGE
              </span>

              <h3>How can we help you?</h3>

              <p>
                Tell us what you need. Complete the form and continue
                the conversation through WhatsApp.
              </p>
            </div>

            <form className="rs-contact-form" onSubmit={handleSubmit}>
              <div className="rs-contact-field">
                <label htmlFor="rs-contact-name">YOUR NAME</label>
                <input
                  id="rs-contact-name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                />
              </div>

              <div className="rs-contact-field">
                <label htmlFor="rs-contact-email">EMAIL ADDRESS</label>
                <input
                  id="rs-contact-email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={120}
                  required
                />
              </div>

              <div className="rs-contact-field">
                <label htmlFor="rs-contact-subject">SUBJECT</label>
                <input
                  id="rs-contact-subject"
                  name="subject"
                  type="text"
                  placeholder="What is your message about?"
                  minLength={3}
                  maxLength={120}
                  required
                />
              </div>

              <div className="rs-contact-field">
                <label htmlFor="rs-contact-message">YOUR MESSAGE</label>
                <textarea
                  id="rs-contact-message"
                  name="message"
                  placeholder="Write your message here..."
                  rows={4}
                  minLength={10}
                  maxLength={1000}
                  required
                />
                <span className="rs-contact-field-hint">
                  Please do not include sensitive medical information.
                </span>
              </div>

              <button className="rs-contact-submit" type="submit">
                <span>CONTINUE TO WHATSAPP</span>
                <span className="rs-contact-submit-icon" aria-hidden="true">
                  ↗
                </span>
                <span className="rs-contact-submit-shine" aria-hidden="true" />
              </button>

              <p
                className="rs-contact-form-status"
                role="status"
                aria-live="polite"
              >
                {formStatus}
              </p>

              <p className="rs-contact-privacy">
                Your message will open in WhatsApp. You must press Send there
                to deliver it.
              </p>
            </form>
          </div>
        </div>

        <div className="rs-contact-footer-line rs-reveal">
          <span>ONE COMMUNITY. COUNTLESS LIVES.</span>
          <span>MADE WITH PURPOSE IN BANGLADESH</span>
        </div>
      </div>
    </section>
  );
}
