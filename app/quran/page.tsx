"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export default function HomePage() {
  const router = useRouter();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [search, setSearch] = useState("");
  const [lang, setLang] = useState<"id" | "en">("id");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const normalize = (str: string) =>
    str
      .toLowerCase()
      .replace(/[-'\s]/g, "")
      .replace(/aa/g, "a")
      .replace(/ii/g, "i")
      .replace(/uu/g, "u");

  // Parse smart search: e.g. "al faatiha ayat 7", "al-fatihah 7", "1:7", "2 ayat 255"
  const parseAyahQuery = (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return null;

    const match =
      trimmed.match(/^(.+?)\s*(?:ayat|:|\s)\s*(\d+)$/i) ||
      trimmed.match(/^(\d+):(\d+)$/);

    if (!match) return null;

    const surahQuery = match[1].trim();
    const ayahNum = parseInt(match[2], 10);
    if (!ayahNum || ayahNum < 1) return null;

    const normQuery = normalize(surahQuery);
    const matchedSurah = surahs.find(
      (s) =>
        s.number.toString() === surahQuery ||
        normalize(s.englishName).includes(normQuery) ||
        normalize(s.englishNameTranslation).includes(normQuery)
    );

    if (matchedSurah && ayahNum <= matchedSurah.numberOfAyahs) {
      return { surah: matchedSurah, ayah: ayahNum };
    }
    return null;
  };

  const directMatch = parseAyahQuery(search);

  useEffect(() => {
    fetch("https://api.alquran.cloud/v1/surah")
      .then((res) => res.json())
      .then((data) => {
        if (data.code === 200 && Array.isArray(data.data)) {
          setSurahs(data.data);
        } else {
          setError("Gagal memuat daftar surah.");
        }
      })
      .catch(() => setError("Terjadi kesalahan jaringan saat memuat surah."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = surahs.filter((s) => {
    const q = search.toLowerCase();
    const normQ = normalize(search);
    return (
      s.englishName.toLowerCase().includes(q) ||
      normalize(s.englishName).includes(normQ) ||
      s.englishNameTranslation.toLowerCase().includes(q) ||
      s.number.toString().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_60%,_#121820_100%)] text-[#f4f1ea]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#2e3a4b] bg-[#1f2835]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-[#3a4759] bg-[#171e28] px-3 py-1.5 text-xs font-medium text-[#d6cca8] transition hover:bg-[#2c3849]"
            >
              ← Portal
            </Link>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#283342] text-lg font-bold text-[#f4f1ea]">
              ۞
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#f4f1ea]">
                Al-Qur&apos;an Digital
              </h1>
              <p className="text-xs text-[#b5ad99]">
                114 Surah • Arab, Latin &amp; Terjemahan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#2e3a4b] bg-[#171e28] p-1 text-xs font-medium">
            <button
              onClick={() => setLang("id")}
              className={`rounded-md px-3 py-1.5 transition ${
                lang === "id"
                  ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                  : "text-[#b5ad99] hover:text-[#f4f1ea]"
              }`}
            >
              Indonesia
            </button>
            <button
              onClick={() => setLang("en")}
              className={`rounded-md px-3 py-1.5 transition ${
                lang === "en"
                  ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                  : "text-[#b5ad99] hover:text-[#f4f1ea]"
              }`}
            >
              English
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Hero & Search */}
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-[#f4f1ea] sm:text-4xl">
            {lang === "id"
              ? "Baca & Pelajari Al-Qur'an"
              : "Read & Explore the Holy Qur'an"}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#b5ad99]">
            {lang === "id"
              ? "Lengkap 114 surah dengan teks Arab, transliterasi Latin, serta terjemahan Bahasa Indonesia dan Inggris."
              : "Complete 114 surahs with Arabic script, Latin transliteration, and Indonesian & English translations."}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (directMatch) {
                router.push(
                  `/surah/${directMatch.surah.number}?lang=${lang}#ayat-${directMatch.ayah}`
                );
              }
            }}
            className="mx-auto mt-6 max-w-md"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === "id"
                  ? "Cari surah atau ayat (mis. Al-Faatiha ayat 7, 2:255)..."
                  : "Search surah or ayah (e.g. Al-Faatiha ayat 7, 2:255)..."
              }
              className="w-full rounded-xl border border-[#3a4759] bg-[#1f2835] px-4 py-3 text-sm text-[#f4f1ea] placeholder-[#8e8777] outline-none transition focus:border-[#d6cca8] focus:ring-1 focus:ring-[#d6cca8]"
            />
          </form>

          {directMatch && (
            <div className="mx-auto mt-4 max-w-md">
              <Link
                href={`/surah/${directMatch.surah.number}?lang=${lang}#ayat-${directMatch.ayah}`}
                className="flex items-center justify-between rounded-xl border border-[#54657d] bg-[#283342] px-4 py-3 text-left text-sm text-[#f4f1ea] transition hover:bg-[#324054]"
              >
                <span>
                  Lompat ke{" "}
                  <strong className="text-[#f4f1ea]">
                    {directMatch.surah.englishName} Ayat {directMatch.ayah}
                  </strong>
                </span>
                <span className="text-xs font-semibold text-[#d6cca8]">
                  Buka →
                </span>
              </Link>
            </div>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/60"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-400/50 bg-red-50 p-6 text-center text-sm text-red-800">
            {error}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((surah) => (
              <Link
                key={surah.number}
                href={`/surah/${surah.number}?lang=${lang}`}
                className="group flex items-center justify-between rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/85 p-5 shadow-sm transition hover:border-[#54657d] hover:bg-[#1f2835]"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#283342] text-sm font-bold text-[#f4f1ea] transition group-hover:bg-[#d6cca8] group-hover:text-[#141a23]">
                    {surah.number}
                  </span>
                  <div>
                    <h3 className="font-semibold text-[#f4f1ea] transition">
                      {surah.englishName}
                    </h3>
                    <p className="text-xs text-[#b5ad99]">
                      {surah.englishNameTranslation} • {surah.numberOfAyahs}{" "}
                      {lang === "id" ? "Ayat" : "Ayahs"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-[#d6cca8]" dir="rtl">
                    {surah.name.replace("سُورَةُ ", "")}
                  </p>
                  <p className="text-[11px] text-[#8e8777]">
                    {surah.revelationType === "Meccan"
                      ? "Makkiyah"
                      : "Madaniyah"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
