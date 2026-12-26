"use client";

import React, { useEffect, useState } from "react";

interface IntroLandingProps {
  onEnter: () => void;
}

export default function IntroLanding({ onEnter }: IntroLandingProps) {
  const [step, setStep] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 250),
      setTimeout(() => setStep(2), 1000),
      setTimeout(() => setStep(3), 1850),
      setTimeout(() => setStep(4), 2600),
      setTimeout(() => setStep(5), 3200),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const handleClose = () => {
    setExiting(true);
    setTimeout(() => {
      onEnter();
    }, 600);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_55%,_#121820_100%)] px-8 transition-opacity duration-700 ${
        exiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,_rgba(214,204,168,0.08),_transparent_50%),radial-gradient(circle_at_80%_20%,_rgba(214,204,168,0.08),_transparent_50%)]" />

      {/* Skip button */}
      <button
        onClick={handleClose}
        className="absolute top-6 right-6 z-10 rounded-full border border-[#3a4759] bg-[#1f2835]/80 px-4 py-1.5 text-xs font-medium text-[#d6cca8] backdrop-blur-sm transition hover:bg-[#283342]"
      >
        Lewati →
      </button>

      {/* Full-screen centered content */}
      <div className="relative z-10 w-full max-w-2xl text-center">
        {/* Step 1: Eyebrow */}
        <p
          className={`text-xs font-semibold tracking-[0.22em] text-[#b5ad99] uppercase transition-all duration-1000 sm:text-sm ${
            step >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          A LITTLE GIFT FROM YOUR DAUGHTER
        </p>

        {/* Step 2: Main Title */}
        <h1
          className={`mt-5 bg-gradient-to-r from-[#f3d9a4] via-[#e5c17b] to-[#cfa355] bg-clip-text text-4xl font-bold tracking-tight text-transparent transition-all duration-1000 sm:text-6xl ${
            step >= 2
              ? "translate-y-0 scale-100 opacity-100"
              : "translate-y-4 scale-95 opacity-0"
          }`}
        >
          To My Beloved Mom &amp; Dad
        </h1>

        {/* Step 3: Subtitle */}
        <p
          className={`mt-4 text-lg italic text-[#b5ad99] transition-all duration-1000 sm:text-xl ${
            step >= 3 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          A little creation, made with love.
        </p>

        {/* Step 4: Animated Divider */}
        <div className="my-10 flex justify-center">
          <div
            className={`h-[1px] bg-[#3a4759] transition-all duration-1000 ${
              step >= 4 ? "w-full opacity-100" : "w-0 opacity-0"
            }`}
          />
        </div>

        {/* Step 5: Signature */}
        <div
          className={`transition-all duration-1000 ${
            step >= 5 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-base text-[#b5ad99]">With love,</p>
          <p className="mt-2 bg-gradient-to-r from-[#f3d9a4] to-[#cfa355] bg-clip-text text-3xl font-bold italic text-transparent sm:text-4xl">
            Dini ♡
          </p>
        </div>
      </div>
    </div>
  );
}
