
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./featured.css";

const slides = [
  {
    image:
      "https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=1400&q=85",
    title: "A gift that gives hope.",
    label: "THE POWER OF DONATION",
  },
  {
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=85",
    title: "Care brings us together.",
    label: "THE HUMAN CONNECTION",
  },
  {
    image:
      "https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1400&q=85",
    title: "Every moment matters.",
    label: "A COMMUNITY THAT CARES",
  },
  {
    image:
      "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1400&q=85",
    title: "Be there when it matters.",
    label: "THE GIFT OF LIFE",
  },
];

const steps = [
  {
    number: "01",
    title: "Become a donor",
    description:
      "Create your account and make yourself available to someone who may need your blood.",
  },
  {
    number: "02",
    title: "Find a connection",
    description:
      "Search by blood group and location to discover donors around Bangladesh.",
  },
  {
    number: "03",
    title: "Send a request",
    description:
      "Share the details of a blood requirement and connect with potential donors.",
  },
  {
    number: "04",
    title: "Make a difference",
    description:
      "A simple connection can become someone's reason to hope.",
  },
];

const features = [
  {
    number: "01",
    title: "Location-based discovery",
    description:
      "Find potential blood donors through blood group, district and upazila.",
  },
  {
    number: "02",
    title: "A connected community",
    description:
      "Bring donors, volunteers and people seeking help together.",
  },
  {
    number: "03",
    title: "Organised donation requests",
    description:
      "Create and manage blood requests with the information that matters.",
  },
];

const facts = [
  {
    value: 8,
    label: "Blood groups",
    description:
      "A positive, A negative, B positive, B negative, AB positive, AB negative, O positive and O negative.",
  },
  {
    value: 64,
    label: "Districts",
    description:
      "A platform designed to support donor discovery throughout Bangladesh.",
  },
  {
    value: 3,
    label: "User roles",
    description:
      "Donors, volunteers and administrators working together.",
  },
];

export default function Featured() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let slideTimer: ReturnType<typeof setInterval> | undefined;

    if (!reduceMotion) {
      slideTimer = setInterval(() => {
        setActiveSlide((current) => (current + 1) % slides.length);
      }, 4600);
    }

    const revealElements =
      section.querySelectorAll<HTMLElement>(".rs-reveal");

    const counters =
      section.querySelectorAll<HTMLElement>("[data-count]");

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -45px 0px",
      }
    );

    revealElements.forEach((element) => {
      revealObserver.observe(element);
    });

    const animateCounter = (element: HTMLElement) => {
      const target = Number(element.dataset.count);

      if (!Number.isFinite(target)) return;

      if (reduceMotion) {
        element.textContent = String(target).padStart(2, "0");
        return;
      }

      const duration = 1800;
      const startTime = performance.now();

      const update = (currentTime: number) => {
        const progress = Math.min(
          (currentTime - startTime) / duration,
          1
        );

        const eased = 1 - Math.pow(1 - progress, 4);
        const currentValue = Math.round(target * eased);

        element.textContent = String(currentValue).padStart(2, "0");

        if (progress < 1) {
          requestAnimationFrame(update);
        } else {
          element.textContent = String(target).padStart(2, "0");
        }
      };

      requestAnimationFrame(update);
    };

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target as HTMLElement);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.55 }
    );

    counters.forEach((counter) => {
      counterObserver.observe(counter);
    });

    return () => {
      if (slideTimer) clearInterval(slideTimer);
      revealObserver.disconnect();
      counterObserver.disconnect();
    };
  }, []);

  return (
    <section
      className="rs-featured"
      ref={sectionRef}
      aria-label="Discover ROKTO-SETU"
    >
      {/* INTRODUCTION AND AUTO IMAGE SLIDESHOW */}
      <section className="rs-intro">
        <div className="rs-container">
          <div className="rs-intro-grid">
            <div className="rs-intro-copy">
              <span className="rs-eyebrow rs-reveal">
                <span className="rs-eyebrow-line" />
                THE POWER OF GIVING
              </span>

              <h2 className="rs-hero-title">
                <span className="rs-title-line rs-reveal">
                  One decision.
                </span>
                <span className="rs-title-line rs-title-accent rs-reveal">
                  A life-changing
                </span>
                <span className="rs-title-line rs-reveal">
                  connection.
                </span>
              </h2>

              <p className="rs-intro-description rs-reveal">
                A blood donation is more than a medical act.
                It is a moment of humanity. ROKTO-SETU helps
                connect people who can give with people who
                need help.
              </p>

              <Link
                href="/search-donors"
                className="rs-primary-link rs-reveal"
              >
                <span className="rs-button-text">
                  Find a blood donor
                </span>
                <span className="rs-button-icon" aria-hidden="true">
                  ↗
                </span>
                <span className="rs-button-shine" />
              </Link>

              <div className="rs-intro-note rs-reveal">
                <span className="rs-note-dot" />
                EVERY CONNECTION CAN MATTER
              </div>
            </div>

            <div className="rs-intro-media rs-reveal">
              <div className="rs-media-corner rs-corner-tl" />
              <div className="rs-media-corner rs-corner-tr" />
              <div className="rs-media-corner rs-corner-bl" />
              <div className="rs-media-corner rs-corner-br" />

              <div className="rs-photo-frame">
                {slides.map((slide, index) => (
                  <div
                    className={`rs-slide ${
                      activeSlide === index ? "is-active" : ""
                    }`}
                    key={slide.image}
                    style={{
                      backgroundImage: `url("${slide.image}")`,
                    }}
                    aria-hidden="true"
                  />
                ))}

                <div className="rs-photo-shade" />

                <div className="rs-photo-caption" key={activeSlide}>
                  <span>{slides[activeSlide].label}</span>
                  <strong>{slides[activeSlide].title}</strong>
                </div>

                <div className="rs-photo-index">
                  <span>
                    0{activeSlide + 1}
                  </span>
                  <i />
                  <span>0{slides.length}</span>
                </div>
              </div>

              <div className="rs-slide-controls" aria-label="Image slides">
                {slides.map((slide, index) => (
                  <button
                    type="button"
                    key={slide.image}
                    className={`rs-slide-dot ${
                      activeSlide === index ? "is-active" : ""
                    }`}
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Show image ${index + 1}`}
                    aria-pressed={activeSlide === index}
                  />
                ))}
              </div>

              <div className="rs-media-side-label">
                ROKTO-SETU / HUMANITY IN MOTION
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="rs-process">
        <div className="rs-container">
          <div className="rs-section-heading rs-reveal">
            <div>
              <span className="rs-eyebrow">
                HOW ROKTO-SETU WORKS
              </span>

              <h2>
                Small steps.
                <br />
                <em>Meaningful impact.</em>
              </h2>
            </div>

            <p>
              Getting connected should feel simple. Follow
              a clear path from creating an account to
              helping someone in need.
            </p>
          </div>

          <div className="rs-process-grid">
            {steps.map((step, index) => (
              <article
                className="rs-process-item rs-reveal"
                key={step.number}
                style={{
                  transitionDelay: `${index * 110}ms`,
                }}
              >
                <div className="rs-process-top">
                  <span>{step.number}</span>
                  <span className="rs-process-arrow">↗</span>
                </div>

                <div className="rs-process-content">
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>

                <div className="rs-process-progress">
                  <span />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHY ROKTO-SETU */}
      <section className="rs-why">
        <div className="rs-container">
          <div className="rs-why-grid">
            <div className="rs-why-media rs-reveal">
              <div
                className="rs-why-photo"
                role="img"
                aria-label="Healthcare professional in a medical environment"
              />

              <div className="rs-why-photo-label">
                <span>CONNECTED BY COMPASSION</span>
                <strong>Help starts with a connection.</strong>
              </div>
            </div>

            <div className="rs-why-copy">
              <div className="rs-why-heading rs-reveal">
                <span className="rs-eyebrow">
                  WHY ROKTO-SETU
                </span>

                <h2>
                  More than
                  <br />
                  a platform.
                  <br />
                  <em>A bridge between lives.</em>
                </h2>

                <p>
                  We bring essential information and people
                  together in one place, helping make the
                  search for blood more organised and accessible.
                </p>
              </div>

              <div className="rs-feature-list">
                {features.map((feature, index) => (
                  <article
                    className="rs-feature-row rs-reveal"
                    key={feature.number}
                    style={{
                      transitionDelay: `${index * 100}ms`,
                    }}
                  >
                    <span className="rs-feature-number">
                      {feature.number}
                    </span>

                    <div className="rs-feature-description">
                      <h3>{feature.title}</h3>
                      <p>{feature.description}</p>
                    </div>

                    <span className="rs-feature-arrow">↗</span>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM FACTS */}
      <section className="rs-facts">
        <div className="rs-container">
          <div className="rs-facts-panel rs-reveal">
            <div className="rs-facts-top">
              <div>
                <span className="rs-eyebrow rs-eyebrow-light">
                  ROKTO-SETU AT A GLANCE
                </span>

                <h2>
                  Built around
                  <br />
                  <em>what matters.</em>
                </h2>
              </div>

              <p>
                A connected platform built to make blood
                donor discovery more accessible across
                Bangladesh.
              </p>
            </div>

            <div className="rs-facts-grid">
              {facts.map((fact, index) => (
                <div
                  className="rs-fact-item"
                  key={fact.label}
                  style={{
                    transitionDelay: `${index * 120}ms`,
                  }}
                >
                  <strong
                    className="rs-counter"
                    data-count={fact.value}
                    aria-label={`${fact.value} ${fact.label}`}
                  >
                    00
                  </strong>

                  <span className="rs-fact-label">
                    {fact.label}
                  </span>

                  <p>{fact.description}</p>
                </div>
              ))}
            </div>

            <div className="rs-facts-footer">
              <span>ROKTO-SETU / MADE TO CONNECT</span>
              <span>EVERY DROP CONNECTS A LIFE.</span>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
