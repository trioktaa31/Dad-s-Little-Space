"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

interface AyahItem {
  numberInSurah: number;
  arabic: string;
  latin: string;
  idTranslation: string;
  enTranslation: string;
  tafsir?: string;
}

interface SurahInfo {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  indonesianNameTranslation?: string;
  description?: string;
  numberOfAyahs: number;
  revelationType: string;
}

function toArabicNumerals(num: number): string {
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return num
    .toString()
    .split("")
    .map((d) => arabicDigits[parseInt(d, 10)] ?? d)
    .join("");
}

function SurahDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const surahId = Number(params.id);
  const initialLang = searchParams.get("lang") === "en" ? "en" : "id";

  const [surahInfo, setSurahInfo] = useState<SurahInfo | null>(null);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [lang, setLang] = useState<"id" | "en" | "both">(initialLang);
  const [showLatin, setShowLatin] = useState(true);
  const [showSummary, setShowSummary] = useState(false);
  const [openTafsir, setOpenTafsir] = useState<Record<number, boolean>>({});
  const [openCopyMenu, setOpenCopyMenu] = useState<number | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const toggleTafsir = (ayahNum: number) => {
    setOpenTafsir((prev) => ({ ...prev, [ayahNum]: !prev[ayahNum] }));
  };

  const handleCopy = async (
    ayah: AyahItem,
    mode: "all" | "arabic" | "latin" | "translation"
  ) => {
    const translationText =
      lang === "id"
        ? ayah.idTranslation
        : lang === "en"
          ? ayah.enTranslation
          : `ID: ${ayah.idTranslation}\nEN: ${ayah.enTranslation}`;

    let textToCopy = "";
    if (mode === "arabic") {
      textToCopy = ayah.arabic;
    } else if (mode === "latin") {
      textToCopy = ayah.latin;
    } else if (mode === "translation") {
      textToCopy = translationText;
    } else {
      textToCopy = `${ayah.arabic}\n\n${ayah.latin}\n\n${translationText}`;
    }

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedAyah(ayah.numberInSurah);
      setOpenCopyMenu(null);
      setTimeout(() => {
        setCopiedAyah((prev) => (prev === ayah.numberInSurah ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard errors if permission is denied
    }
  };

  const handleCopyArabic = async (ayahNumber: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayahNumber);
      setTimeout(() => {
        setCopiedAyah((prev) => (prev === ayahNumber ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard errors if permission is denied
    }
  };

  useEffect(() => {
    if (!surahId || surahId < 1 || surahId > 114) {
      setError("Nomor surah tidak valid.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    Promise.all([
      fetch(
        `https://api.alquran.cloud/v1/surah/${surahId}/editions/quran-uthmani,en.transliteration,id.indonesian,en.asad`
      ).then((res) => res.json()),
      fetch(`https://equran.id/api/v2/surat/${surahId}`)
        .then((res) => res.json())
        .catch(() => null),
      fetch(`https://equran.id/api/v2/tafsir/${surahId}`)
        .then((res) => res.json())
        .catch(() => null),
    ])
      .then(([data, equranSurat, equranTafsir]) => {
        if (data.code === 200 && Array.isArray(data.data) && data.data.length === 4) {
          const [arabicEd, latinEd, idEd, enEd] = data.data;
          const suratData = equranSurat?.code === 200 ? equranSurat.data : null;
          const tafsirList: Array<{ ayat: number; teks: string }> =
            equranTafsir?.code === 200 ? equranTafsir.data?.tafsir || [] : [];

          const cleanDescription = suratData?.deskripsi
            ? suratData.deskripsi.replace(/<[^>]+>/g, "")
            : undefined;

          setSurahInfo({
            number: arabicEd.number,
            name: arabicEd.name,
            englishName: arabicEd.englishName,
            englishNameTranslation: arabicEd.englishNameTranslation,
            indonesianNameTranslation: suratData?.arti,
            description: cleanDescription,
            numberOfAyahs: arabicEd.numberOfAyahs,
            revelationType: arabicEd.revelationType,
          });

          const combined: AyahItem[] = arabicEd.ayahs.map(
            (a: { numberInSurah: number; text: string }, idx: number) => {
              const tafsirItem = tafsirList.find(
                (t) => t.ayat === a.numberInSurah
              );
              return {
                numberInSurah: a.numberInSurah,
                arabic: a.text,
                latin: latinEd.ayahs[idx]?.text || "",
                idTranslation: idEd.ayahs[idx]?.text || "",
                enTranslation: enEd.ayahs[idx]?.text || "",
                tafsir: tafsirItem?.teks,
              };
            }
          );
          setAyahs(combined);
        } else {
          setError("Gagal memuat ayat surah.");
        }
      })
      .catch(() => setError("Terjadi kesalahan jaringan saat memuat surah."))
      .finally(() => setLoading(false));
  }, [surahId]);

  useEffect(() => {
    if (!loading && ayahs.length > 0 && window.location.hash) {
      const id = window.location.hash.slice(1);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [loading, ayahs]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_60%,_#121820_100%)] text-[#f4f1ea]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-50 border-b border-[#2e3a4b] bg-[#1f2835]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <Link
            href="/quran"
            className="inline-flex items-center gap-2 rounded-lg border border-[#3a4759] bg-[#171e28] px-3 py-1.5 text-xs font-medium text-[#d6cca8] transition hover:bg-[#2c3849]"
          >
            ← Daftar Surah
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Toggle Latin */}
            <button
              onClick={() => setShowLatin(!showLatin)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                showLatin
                  ? "border-[#d6cca8] bg-[#d6cca8] text-[#141a23]"
                  : "border-[#3a4759] bg-[#171e28] text-[#b5ad99]"
              }`}
            >
              Latin: {showLatin ? "ON" : "OFF"}
            </button>

            {/* Language Selector */}
            <div className="flex items-center rounded-lg border border-[#2e3a4b] bg-[#171e28] p-1 text-xs font-medium">
              <button
                onClick={() => setLang("id")}
                className={`rounded-md px-2.5 py-1 transition ${
                  lang === "id"
                    ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                    : "text-[#b5ad99] hover:text-[#f4f1ea]"
                }`}
              >
                Indonesia
              </button>
              <button
                onClick={() => setLang("en")}
                className={`rounded-md px-2.5 py-1 transition ${
                  lang === "en"
                    ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                    : "text-[#b5ad99] hover:text-[#f4f1ea]"
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLang("both")}
                className={`rounded-md px-2.5 py-1 transition ${
                  lang === "both"
                    ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                    : "text-[#b5ad99] hover:text-[#f4f1ea]"
                }`}
              >
                ID + EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/60"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-400/50 bg-red-50 p-6 text-center text-sm text-red-800">
            {error}
          </div>
        ) : (
          <>
            {/* Surah Header */}
            {surahInfo && (
              <div className="mb-8 rounded-3xl border border-[#2e3a4b] bg-[#1f2835]/90 p-8 text-center shadow-sm">
                <p className="text-3xl font-bold text-[#f4f1ea]" dir="rtl">
                  {surahInfo.name}
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#f4f1ea] sm:text-3xl">
                  {surahInfo.number}. {surahInfo.englishName}
                </h1>
                <p className="mt-1 text-sm text-[#b5ad99]">
                  {surahInfo.indonesianNameTranslation
                    ? `${surahInfo.indonesianNameTranslation} (${surahInfo.englishNameTranslation})`
                    : surahInfo.englishNameTranslation}{" "}
                  •{" "}
                  {surahInfo.revelationType === "Meccan"
                    ? "Makkiyah"
                    : "Madaniyah"}{" "}
                  • {surahInfo.numberOfAyahs} Ayat
                </p>
                {surahInfo.description && (
                  <div className="mt-5">
                    <button
                      onClick={() => setShowSummary(!showSummary)}
                      className="rounded-full border border-[#3a4759] bg-[#171e28] px-4 py-1.5 text-xs font-semibold text-[#d6cca8] transition hover:bg-[#2c3849]"
                    >
                      {showSummary
                        ? "Tutup Ringkasan Surah ▲"
                        : "Lihat Ringkasan & Isi Surah ▼"}
                    </button>
                    {showSummary && (
                      <div className="mt-4 space-y-3 rounded-2xl border border-[#2e3a4b] bg-[#171e28]/90 p-5 text-justify text-sm leading-relaxed text-[#d6cca8]">
                        {surahInfo.description
                          .split(/\n+/)
                          .filter(Boolean)
                          .map((para, idx) => (
                            <p key={idx}>{para.trim()}</p>
                          ))}
                      </div>
                    )}
                  </div>
                )}
                {surahInfo.number !== 1 && surahInfo.number !== 9 && (
                  <p
                    className="mt-6 border-t border-[#2e3a4b] pt-6 text-2xl text-[#d6cca8]"
                    dir="rtl"
                  >
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </p>
                )}
              </div>
            )}

            {/* Ayahs List */}
            <div className="space-y-5">
              {ayahs.map((ayah) => (
                <div
                  key={ayah.numberInSurah}
                  id={`ayat-${ayah.numberInSurah}`}
                  className="scroll-mt-24 rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/85 p-6 shadow-sm transition hover:border-[#54657d]"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#283342] px-2.5 text-xs font-bold text-[#f4f1ea]">
                      {surahInfo?.number}:{ayah.numberInSurah}
                    </span>
                    <div className="relative">
                      <button
                        onClick={() =>
                          setOpenCopyMenu(
                            openCopyMenu === ayah.numberInSurah
                              ? null
                              : ayah.numberInSurah
                          )
                        }
                        className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                          copiedAyah === ayah.numberInSurah
                            ? "border-[#d6cca8] bg-[#d6cca8] text-[#141a23]"
                            : "border-[#3a4759] bg-[#171e28] text-[#d6cca8] hover:bg-[#2c3849]"
                        }`}
                      >
                        {copiedAyah === ayah.numberInSurah
                          ? "✓ Tersalin"
                          : "Salin ▼"}
                      </button>

                      {openCopyMenu === ayah.numberInSurah && (
                        <div className="absolute right-0 z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-[#3a4759] bg-[#171e28] py-1 shadow-xl">
                          <button
                            onClick={() => handleCopy(ayah, "all")}
                            className="block w-full px-3.5 py-2 text-left text-xs text-[#f4f1ea] transition hover:bg-[#283342]"
                          >
                            Salin Semua (1 Ayat)
                          </button>
                          <button
                            onClick={() => handleCopy(ayah, "arabic")}
                            className="block w-full px-3.5 py-2 text-left text-xs text-[#d6cca8] transition hover:bg-[#283342]"
                          >
                            Salin Arab
                          </button>
                          <button
                            onClick={() => handleCopy(ayah, "latin")}
                            className="block w-full px-3.5 py-2 text-left text-xs text-[#d6cca8] transition hover:bg-[#283342]"
                          >
                            Salin Latin
                          </button>
                          <button
                            onClick={() => handleCopy(ayah, "translation")}
                            className="block w-full px-3.5 py-2 text-left text-xs text-[#d6cca8] transition hover:bg-[#283342]"
                          >
                            Salin Terjemahan
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Arabic */}
                  <p
                    className="text-right text-2xl leading-[2.2] font-medium text-[#f4f1ea] sm:text-3xl sm:leading-[2.3]"
                    dir="rtl"
                  >
                    {ayah.arabic}{" "}
                    <span className="text-[#d6cca8]">
                      ﴿{toArabicNumerals(ayah.numberInSurah)}﴾
                    </span>
                  </p>

                  {/* Latin */}
                  {showLatin && (
                    <p className="mt-4 text-sm italic leading-relaxed text-[#b5ad99]">
                      {ayah.latin}
                    </p>
                  )}

                  {/* Translations */}
                  <div className="mt-4 space-y-2 border-t border-[#2e3a4b] pt-4 text-sm leading-relaxed text-[#f4f1ea]">
                    {(lang === "id" || lang === "both") && (
                      <p>
                        {lang === "both" && (
                          <span className="mr-2 rounded bg-[#283342] px-1.5 py-0.5 text-[10px] font-semibold text-[#d6cca8]">
                            ID
                          </span>
                        )}
                        {ayah.idTranslation}
                      </p>
                    )}
                    {(lang === "en" || lang === "both") && (
                      <p className={lang === "both" ? "text-[#b5ad99]" : ""}>
                        {lang === "both" && (
                          <span className="mr-2 rounded bg-[#283342] px-1.5 py-0.5 text-[10px] font-semibold text-[#d6cca8]">
                            EN
                          </span>
                        )}
                        {ayah.enTranslation}
                      </p>
                    )}
                  </div>

                  {/* Tafsir / Makna Ayat */}
                  {ayah.tafsir && (
                    <div className="mt-4">
                      <button
                        onClick={() => toggleTafsir(ayah.numberInSurah)}
                        className="text-xs font-semibold text-[#d6cca8] underline decoration-[#54657d] underline-offset-4 transition hover:text-[#f4f1ea]"
                      >
                        {openTafsir[ayah.numberInSurah]
                          ? "Tutup Makna / Tafsir ▲"
                          : "Lihat Makna / Tafsir Ayat ▼"}
                      </button>
                      {openTafsir[ayah.numberInSurah] && (
                        <div className="mt-3 space-y-3 rounded-xl border border-[#2e3a4b] bg-[#171e28]/90 p-4 text-justify text-xs leading-relaxed text-[#b5ad99] sm:text-sm">
                          {ayah.tafsir
                            .split(/\n+/)
                            .filter(Boolean)
                            .map((para, idx) => (
                              <p key={idx}>{para.trim()}</p>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Prev / Next Surah Navigation */}
            <div className="mt-10 flex items-center justify-between border-t border-[#2e3a4b] pt-6">
              {surahId > 1 ? (
                <Link
                  href={`/surah/${surahId - 1}`}
                  className="rounded-xl border border-[#3a4759] bg-[#1f2835] px-4 py-2.5 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#283342]"
                >
                  ← Surah Sebelumnya
                </Link>
              ) : (
                <div />
              )}
              {surahId < 114 ? (
                <Link
                  href={`/surah/${surahId + 1}`}
                  className="rounded-xl border border-[#3a4759] bg-[#1f2835] px-4 py-2.5 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#283342]"
                >
                  Surah Berikutnya →
                </Link>
              ) : (
                <div />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function SurahDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_60%,_#121820_100%)]" />
      }
    >
      <SurahDetailContent />
    </Suspense>
  );
}
