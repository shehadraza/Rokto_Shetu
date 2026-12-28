
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import "./hero.css";

const scenes = [
  {
    eyebrow: "THE POWER OF ONE DROP",
    title: (
      <>
        Every Drop
        <br />
        Connects <em>a Life.</em>
      </>
    ),
    description:
      "A single drop carries the possibility of a new beginning.",
  },
  {
    eyebrow: "A MOMENT OF TRANSFORMATION",
    title: (
      <>
        A World
        <br />
        <em>of Hope.</em>
      </>
    ),
    description:
      "One small act can create a life-changing difference.",
  },
  {
    eyebrow: "EVERY CELL MATTERS",
    title: (
      <>
        Life in
        <br />
        <em>Every Drop.</em>
      </>
    ),
    description:
      "Every blood cell represents a chance to keep life moving.",
  },
  {
    eyebrow: "THE JOURNEY OF LIFE",
    title: (
      <>
        Keep Life
        <br />
        <em>Flowing.</em>
      </>
    ),
    description:
      "Your decision can help someone see another tomorrow.",
  },
];

const VIDEO_SOURCE = "/videos/hero/blood-drop-intro.mp4";

export default function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeScene, setActiveScene] = useState(0);

  function updateScene() {
    const video = videoRef.current;

    if (
      !video ||
      !Number.isFinite(video.duration) ||
      video.duration <= 0
    ) {
      return;
    }

    const progress = video.currentTime / video.duration;

    const nextScene = Math.min(
      scenes.length - 1,
      Math.floor(progress * scenes.length)
    );

    setActiveScene((currentScene) =>
      currentScene === nextScene ? currentScene : nextScene
    );
  }

  const currentScene = scenes[activeScene];

  return (
    <section
      className="rs-hero"
      aria-label="ROKTO-SETU introduction"
    >
      <div className="rs-video-layer">
        <video
          ref={videoRef}
          className="rs-background-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onLoadedMetadata={updateScene}
          onTimeUpdate={updateScene}
          aria-hidden="true"
        >
          <source src={VIDEO_SOURCE} type="video/mp4" />
          Your browser does not support HTML5 video.
        </video>

        <div className="rs-video-overlay" />
        <div className="rs-motion-orb rs-motion-orb-one" />
        <div className="rs-motion-orb rs-motion-orb-two" />
        <div className="rs-motion-line" />
      </div>

      <div className="rs-hero-container">
        <div className="rs-hero-content">
          {/* Only this content changes with the video */}
          <div
            className="rs-scene-content"
            key={activeScene}
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="rs-main-eyebrow">
              <span className="rs-eyebrow-dot" />
              {currentScene.eyebrow}
            </div>

            <h1 className="rs-main-heading">
              {currentScene.title}
            </h1>

            <p className="rs-main-description">
              {currentScene.description}
            </p>
          </div>

          {/* Buttons stay outside the changing scene */}
          <div className="rs-hero-actions">
            <Link
              href="/register"
              className="rs-button rs-join-button"
            >
              <span>Join as a Donor</span>

              <svg
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 10H16M10 4L16 10L10 16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <span className="rs-button-shine" aria-hidden="true" />
            </Link>

            <Link
              href="/search-donors"
              className="rs-button rs-search-button"
            >
              <span>Search Donors</span>
              <span className="rs-button-shine" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="rs-hero-bottom">
          <span className="rs-bottom-line" />
          <span>ONE DROP CAN MAKE A DIFFERENCE</span>
        </div>
      </div>
    </section>
  );
}
