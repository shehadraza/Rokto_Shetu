
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "./hero.css";

const scenes = [
  {
    style: "modern",
    title: (
      <>
        Every Drop
        <br />
        <span>Connects a Life</span>
      </>
    ),
    description:
      "A single donation can make a life-changing difference. Be the reason someone gets another chance.",
  },
  {
    style: "elegant",
    title: (
      <>
        Give Blood
        <br />
        <span>Give Hope</span>
      </>
    ),
    description:
      "Your contribution matters. Connect with people who need blood and become part of something meaningful.",
  },
  {
    style: "editorial",
    title: (
      <>
        Be Someone's
        <br />
        <span>Reason to Live</span>
      </>
    ),
    description:
      "Every donor has the power to make a difference. Your small act of kindness can save a life.",
  },
  {
    style: "minimal",
    title: (
      <>
        Together We
        <br />
        <span>Save Lives</span>
      </>
    ),
    description:
      "Join a community of donors and help make safe, timely blood donation accessible to everyone.",
  },
];

export default function Hero() {
  const [currentScene, setCurrentScene] = useState(0);

  useEffect(() => {
    const video = document.querySelector<HTMLVideoElement>(
      ".rs-background-video"
    );

    if (!video) return;

    const handleTimeUpdate = () => {
      if (!video.duration || !Number.isFinite(video.duration)) return;

      const progress = video.currentTime / video.duration;
      const nextScene = Math.min(
        scenes.length - 1,
        Math.floor(progress * scenes.length)
      );

      setCurrentScene((previous) =>
        previous === nextScene ? previous : nextScene
      );
    };

    video.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, []);

  const scene = scenes[currentScene];

  return (
    <section className="rs-hero">
      <div className="rs-video-wrapper">
        <video
          className="rs-background-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        >
          <source
            src="/videos/hero/blood-drop-intro.mp4"
            type="video/mp4"
          />
        </video>
      </div>

      <div className="rs-hero-overlay" />

      <div className="rs-hero-effects" aria-hidden="true">
        <div className="rs-hero-glow rs-hero-glow-one" />
        <div className="rs-hero-glow rs-hero-glow-two" />
        <div className="rs-hero-line" />
      </div>

      <div className="rs-hero-container">
        <div
          className={`rs-hero-content rs-font-${scene.style}`}
          key={currentScene}
        >
          <h1 className="rs-hero-title">{scene.title}</h1>

          <p className="rs-hero-description">{scene.description}</p>
        </div>

        <div className="rs-hero-actions">
          <Link href="/register" className="rs-hero-button rs-primary-button">
            Become a Donor
            <span className="rs-button-arrow" aria-hidden="true">
              →
            </span>
          </Link>

          <Link
            href="/search-donors"
            className="rs-hero-button rs-secondary-button"
          >
            Find a Donor
            <span className="rs-button-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
