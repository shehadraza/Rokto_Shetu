
"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import "./login.css";

const slides = [
  {
    image:
      "https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=2200&q=90",
    eyebrow: "A LITTLE GIFT. A LIFETIME OF HOPE.",
    title: "Your blood can give someone another tomorrow.",
    description:
      "One generous decision can become someone's second chance at life.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=2200&q=90",
    eyebrow: "CARE CONNECTS US ALL.",
    title: "Behind every donation, there is a story worth saving.",
    description:
      "Together, we bring donors and people in need closer to each other.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=2200&q=90",
    eyebrow: "GIVE BLOOD. SHARE HOPE.",
    title: "A few moments of yours. A lifetime for someone.",
    description:
      "Be part of a community built around compassion, connection and care.",
  },
];

function BrandLogo() {
  return (
    <Link href="/" className="login-brand" aria-label="ROKTO-SETU home">
      <span className="login-brand-wordmark" aria-label="ROKTO-SETU">
        {"ROKTO-SETU".split("").map((letter, index) => (
          <span
            key={`${letter}-${index}`}
            className="login-brand-letter"
            style={{ "--letter-index": index } as CSSProperties}
          >
            {letter}
          </span>
        ))}
      </span>

      <span className="login-brand-tagline">
        EVERY DROP CONNECTS A LIFE
      </span>

      <span className="login-brand-line" />
    </Link>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [activeSlide, setActiveSlide] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6500);

    return () => window.clearInterval(interval);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message || "Unable to sign in. Please try again.",
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const currentSlide = slides[activeSlide];

  return (
    <main className="login-page">
      <div className="login-background" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentSlide.image}
            className="login-background-image"
            style={{ backgroundImage: `url("${currentSlide.image}")` }}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.8, ease: "easeInOut" },
              scale: { duration: 7, ease: "linear" },
            }}
          />
        </AnimatePresence>
        <div className="login-background-shade" />
        <div className="login-background-grain" />
        <div className="login-background-glow login-background-glow-one" />
        <div className="login-background-glow login-background-glow-two" />
      </div>

      <div className="login-page-shell">
        <header className="login-topbar">
          <BrandLogo />

          <div className="login-topbar-note">
            <motion.div
  className="login-dashboard-wrap"
  initial={{ opacity: 0, x: 24, scale: 0.94 }}
  animate={{ opacity: 1, x: 0, scale: 1 }}
  transition={{
    duration: 0.85,
    ease: [0.22, 1, 0.36, 1],
  }}
  whileHover={{
    y: -4,
    scale: 1.045,
    transition: { type: "spring", stiffness: 280, damping: 16 },
  }}
  whileTap={{ scale: 0.94 }}
>
  <Link href="/" className="login-dashboard-button">
    <span className="login-dashboard-label">Dashboard</span>

    <motion.span
      className="login-dashboard-arrow"
      initial={{ x: 0, rotate: 0 }}
      whileHover={{ x: 5, rotate: -45 }}
      transition={{ type: "spring", stiffness: 350, damping: 12 }}
    >
      <ArrowRight size={17} strokeWidth={2.2} />
    </motion.span>

    <span className="login-dashboard-shine" />
    <span className="login-dashboard-glow" />
  </Link>
</motion.div>
            <span className="login-live-dot" />
            A COMMUNITY THAT CARES
          </div>
        </header>

        <div className="login-main-content">
          <section className="login-story" aria-label="ROKTO-SETU community">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide}
                className="login-story-content"
                initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -18, filter: "blur(5px)" }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="login-story-eyebrow">
                  <span />
                  {currentSlide.eyebrow}
                </div>

                <h1>{currentSlide.title}</h1>

                <p>{currentSlide.description}</p>
              </motion.div>
            </AnimatePresence>

            <div className="login-story-bottom">
              <div className="login-story-symbol">
                <HeartPulse size={19} strokeWidth={1.7} />
              </div>
              <div>
                <strong>Every donor makes a difference.</strong>
                <span>One connection can change everything.</span>
              </div>
            </div>
          </section>

          <section className="login-form-section">
            <div className="login-form-glass">
              <div className="login-glass-reflection" />
              <div className="login-glass-orbit login-glass-orbit-one" />
              <div className="login-glass-orbit login-glass-orbit-two" />

              <motion.div
                className="login-form-inner"
                initial={{ opacity: 0, y: 35, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.9,
                  delay: 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="login-form-heading">
                  

                  <span className="login-form-kicker">WELCOME BACK</span>

                  <h2>
                    Good to see
                    <br />
                    <span>you again.</span>
                  </h2>

                  <p>
                    Sign in to continue making a difference. Someone out
                    there might be waiting for you.
                  </p>
                </div>

                <form className="login-form" onSubmit={handleSubmit}>
                  <div className="login-field">
                    <label htmlFor="login-email">EMAIL ADDRESS</label>

                    <div className="login-input-wrap">
                      <Mail size={18} aria-hidden="true" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="login-field">
                    <div className="login-password-label">
                      <label htmlFor="login-password">PASSWORD</label>
                    </div>

                    <div className="login-input-wrap">
                      <LockKeyhole size={18} aria-hidden="true" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                      />

                      <button
                        type="button"
                        className="login-password-toggle"
                        onClick={() =>
                          setShowPassword((current) => !current)
                        }
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        className="login-error"
                        role="alert"
                        initial={{ opacity: 0, y: -8, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: -5, height: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="submit"
                    className="login-submit"
                    disabled={isLoading}
                    whileHover={
                      !isLoading
                        ? { y: -4, scale: 1.012 }
                        : undefined
                    }
                    whileTap={
                      !isLoading
                        ? { scale: 0.975, y: 0 }
                        : undefined
                    }
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 19,
                    }}
                  >
                    <span className="login-submit-shine" />
                    <span className="login-submit-text">
                      {isLoading ? "Signing you in..." : "Sign in to your account"}
                    </span>

                    {isLoading ? (
                      <span className="login-button-spinner" />
                    ) : (
                      <ArrowRight
                        className="login-submit-arrow"
                        size={19}
                      />
                    )}
                  </motion.button>
                </form>

                <div className="login-security-note">
                  <ShieldCheck size={17} />
                  <span>Your account and information are protected.</span>
                </div>

                <div className="login-register-link">
                  <span>New to ROKTO-SETU?</span>
                  <Link href="/register">
                    Create an account <ArrowRight size={15} />
                  </Link>
                </div>

                <div className="login-bottom-note">
                  <span />
                  <p>GIVE BLOOD. CONNECT LIVES. KEEP HOPE ALIVE.</p>
                  <span />
                </div>
              </motion.div>
            </div>
          </section>
        </div>

        <footer className="login-page-footer">
          <span>ROKTO-SETU</span>
          <span>WOVEN TOGETHER BY HUMANITY</span>
        </footer>
      </div>
    </main>
  );
}
