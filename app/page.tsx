"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import IntroLanding from "@/components/IntroLanding";

export default function PortalPage() {
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("quran_intro_seen");
    if (!seen) {
      setShowIntro(true);
    }
  }, []);

  const handleEnterSite = () => {
    sessionStorage.setItem("quran_intro_seen", "true");
    setShowIntro(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_60%,_#121820_100%)] text-[#f4f1ea]">
      {showIntro && <IntroLanding onEnter={handleEnterSite} />}

      {/* Top Bar */}
      <header className="border-b border-[#2e3a4b] bg-[#1a222d]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold tracking-wide text-[#d6cca8]">
            Portal Utama
          </span>
          <button
            onClick={() => setShowIntro(true)}
            className="rounded-lg border border-[#3a4759] bg-[#171e28] px-3 py-1.5 text-xs font-medium text-[#d6cca8] transition hover:bg-[#2c3849]"
          >
            Putar Intro
          </button>
        </div>
      </header>

      {/* Portal Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="mb-12 text-center">
          <span className="inline-block rounded-full border border-[#3a4759] bg-[#1f2835] px-3.5 py-1 text-xs font-medium text-[#b5ad99]">
            Selamat Datang
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#f4f1ea] sm:text-5xl">
            Pilih Menu Utama
          </h1>
          <p className="mt-3 text-sm text-[#b5ad99] sm:text-base">
            Silakan pilih fitur yang ingin Anda gunakan hari ini.
          </p>
        </div>

        <div className="grid w-full max-w-5xl gap-6 sm:grid-cols-3">
          {/* Card 1: Al-Qur'an */}
          <Link
            href="/quran"
            className="group flex flex-col justify-between rounded-3xl border border-[#2e3a4b] bg-[#1f2835]/90 p-8 shadow-sm transition hover:-translate-y-1 hover:border-[#54657d] hover:shadow-md"
          >
            <div>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#283342] text-3xl text-[#f4f1ea] transition group-hover:bg-[#d6cca8] group-hover:text-[#141a23]">
                ۞
              </span>
              <h2 className="mt-6 text-2xl font-bold text-[#f4f1ea]">
                Buka Al-Qur&apos;an
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#b5ad99]">
                Baca lengkap 114 surah dengan teks Arab, Latin, terjemahan
                Indonesia &amp; Inggris, pencarian ayat, serta salin teks Arab.
              </p>
            </div>
            <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#d6cca8]">
              Masuk ke Al-Qur&apos;an{" "}
              <span className="transition group-hover:translate-x-1">→</span>
            </div>
          </Link>

          {/* Card 2: Transcribe Video YouTube */}
          <Link
            href="/transcribe"
            className="group flex flex-col justify-between rounded-3xl border border-[#2e3a4b] bg-[#1f2835]/90 p-8 shadow-sm transition hover:-translate-y-1 hover:border-[#54657d] hover:shadow-md"
          >
            <div>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#283342] text-2xl text-[#f4f1ea] transition group-hover:bg-[#d6cca8] group-hover:text-[#141a23]">
                ▶
              </span>
              <h2 className="mt-6 text-2xl font-bold text-[#f4f1ea]">
                Transcribe Video YouTube
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#b5ad99]">
                Ubah ucapan atau subtitle dari link video YouTube menjadi teks
                transkrip lengkap yang mudah dibaca dan disalin.
              </p>
            </div>
            <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#d6cca8]">
              Buka Transcriber{" "}
              <span className="transition group-hover:translate-x-1">→</span>
            </div>
          </Link>

          {/* Card 3: Foto Buku ke Teks (OCR) */}
          <Link
            href="/ocr"
            className="group flex flex-col justify-between rounded-3xl border border-[#2e3a4b] bg-[#1f2835]/90 p-8 shadow-sm transition hover:-translate-y-1 hover:border-[#54657d] hover:shadow-md"
          >
            <div>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#283342] text-2xl text-[#f4f1ea] transition group-hover:bg-[#d6cca8] group-hover:text-[#141a23]">
                📷
              </span>
              <h2 className="mt-6 text-2xl font-bold text-[#f4f1ea]">
                Foto Buku ke Teks
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#b5ad99]">
                Foto atau unggah halaman buku untuk mengubah tulisan di dalamnya
                menjadi teks ketikan yang siap disalin.
              </p>
            </div>
            <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#d6cca8]">
              Buka OCR{" "}
              <span className="transition group-hover:translate-x-1">→</span>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
