"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface Segment {
  start: number;
  text: string;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

export default function TranscribePage() {
  const [url, setUrl] = useState("");
  const [lang, setLang] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [segments, setSegments] = useState<Segment[]>([]);
  const [fullText, setFullText] = useState("");
  const [detectedLang, setDetectedLang] = useState("");
  const [copied, setCopied] = useState(false);
  const [openCopyMenu, setOpenCopyMenu] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [viewMode, setViewMode] = useState<"raw" | "clean">("raw");

  const getCleanTranscriptParagraphs = (segs: Segment[]): string[] => {
    if (segs.length === 0) return [];
    const fillerRegex =
      /\b(hm+|eh+|em+|emm+|oh+|oke|ok|iya|ya+|kan|nah|gitu|sih|dong|deh|nih|tuh|um+|uh+|ah+|apa namanya|you know)\b/gi;

    const cleanedSegments = segs
      .map((s) =>
        s.text
          .replace(fillerRegex, "")
          // Remove consecutive repeated words (e.g. "saya saya" -> "saya")
          .replace(/\b([a-zA-Z\u00C0-\u024F]+)(\s+\1\b)+/gi, "$1")
          .replace(/\s{2,}/g, " ")
          .replace(/\s+([.,!?;:])/g, "$1")
          .replace(/^[,\s.\-]+|[,\s\-]+$/g, "")
          .trim()
      )
      .filter((t) => t.length > 0);

    // Group every 5 segments into a readable paragraph and deduplicate across segment boundaries
    const paragraphs: string[] = [];
    for (let i = 0; i < cleanedSegments.length; i += 5) {
      const chunk = cleanedSegments
        .slice(i, i + 5)
        .join(" ")
        .replace(/\b([a-zA-Z\u00C0-\u024F]+)(\s+\1\b)+/gi, "$1")
        .replace(/\s{2,}/g, " ")
        .trim();
      if (chunk) {
        const capitalized = chunk.charAt(0).toUpperCase() + chunk.slice(1);
        paragraphs.push(
          /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`
        );
      }
    }
    return paragraphs;
  };

  const cleanParagraphs = getCleanTranscriptParagraphs(segments);

  const getSegmentSuggestion = (
    seg: Segment,
    nextSeg?: Segment
  ): string | null => {
    const raw = seg.text.trim();
    if (!raw) return null;

    // Common Indonesian auto-caption speech-to-text fixes
    const fixes: Array<[RegExp, string]> = [
      [/\bma\s+jang\b/gi, "macam"],
      [/\baja\b/gi, "saja"],
      [/\bgak\b|\bga\b|\bnggak\b|\bngga\b/gi, "tidak"],
      [/\byg\b/gi, "yang"],
      [/\bdgn\b/gi, "dengan"],
      [/\bkalo\b/gi, "kalau"],
      [/\bbgt\b/gi, "banget"],
      [/\butk\b/gi, "untuk"],
      [/\bkrn\b/gi, "karena"],
      [/\btp\b/gi, "tapi"],
      [/\bsdh\b/gi, "sudah"],
      [/\bblm\b/gi, "belum"],
      [/\bdlm\b/gi, "dalam"],
      [/\bjg\b/gi, "juga"],
      [/\bdr\b/gi, "dari"],
      [/\bgmn\b/gi, "bagaimana"],
      [/\bknp\b/gi, "kenapa"],
    ];

    let fixed = raw;
    let changed = false;
    for (const [pattern, replacement] of fixes) {
      if (pattern.test(fixed)) {
        fixed = fixed.replace(pattern, replacement);
        changed = true;
      }
    }

    // Check if sentence is cut off at the end (ends with preposition/conjunction)
    const cutOffRegex =
      /\b(ke|di|dari|yang|dan|untuk|karena|atau|kalau|jika|dengan|pada|oleh|sebagai|adalah|yaitu)$/i;
    const isCutOff = cutOffRegex.test(raw) && nextSeg?.text;

    if (isCutOff && nextSeg) {
      const nextPreview = nextSeg.text.split(/\s+/).slice(0, 5).join(" ");
      return `${fixed} ${nextPreview}...`;
    }

    return changed ? fixed : null;
  };

  const generateSummary = (segs: Segment[]): string[] => {
    if (segs.length === 0) return [];

    // Group segments into 3 logical parts: Pembuka, Inti Pembahasan, Penutup
    const total = segs.length;
    const partSize = Math.max(1, Math.ceil(total / 3));
    const parts = [
      segs.slice(0, partSize),
      segs.slice(partSize, partSize * 2),
      segs.slice(partSize * 2),
    ].filter((p) => p.length > 0);

    const labels = ["Pembuka", "Inti Pembahasan", "Penutup"];

    return parts.map((part, idx) => {
      const combined = part.map((s) => s.text).join(" ").trim();
      // Take up to ~280 chars cleanly at word boundary
      const snippet =
        combined.length > 280
          ? combined.slice(0, 280).replace(/\s+\S*$/, "") + "..."
          : combined;
      const label = labels[idx] || `Bagian ${idx + 1}`;
      return `${label}: ${snippet}`;
    });
  };

  const summaryPoints = generateSummary(segments);

  const isValidYouTubeUrl = (input: string) => {
    return /(?:youtube\.com\/(?:watch\?v=|shorts\/|live\/|embed\/)|youtu\.be\/)[\w-]{6,}/.test(
      input.trim()
    );
  };

  const fetchTranscript = async (targetUrl: string, targetLang: string) => {
    if (!isValidYouTubeUrl(targetUrl)) return;

    setLoading(true);
    setError("");
    setSegments([]);
    setFullText("");

    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, lang: targetLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal melakukan transkripsi.");
      } else {
        setSegments(data.segments || []);
        setFullText(data.fullText || "");
        setDetectedLang(data.language || "");
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isValidYouTubeUrl(url)) return;
    const timer = setTimeout(() => {
      fetchTranscript(url, lang);
    }, 500);
    return () => clearTimeout(timer);
  }, [url, lang]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    await fetchTranscript(url, lang);
  };

  const handleCopy = async (withTimestamp: boolean) => {
    if (segments.length === 0) return;
    const textToCopy = withTimestamp
      ? segments
          .map((seg) => `[${formatTime(seg.start)}] ${seg.text}`)
          .join("\n")
      : viewMode === "clean"
        ? cleanParagraphs.join("\n\n")
        : segments.map((seg) => seg.text).join(" ");
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setOpenCopyMenu(false);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopySummary = async () => {
    if (summaryPoints.length === 0) return;
    await navigator.clipboard.writeText(
      summaryPoints.map((p) => `• ${p}`).join("\n")
    );
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#232d3b_0%,_#1a222d_60%,_#121820_100%)] text-[#f4f1ea]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#2e3a4b] bg-[#1f2835]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="rounded-lg border border-[#3a4759] bg-[#171e28] px-3 py-1.5 text-xs font-medium text-[#d6cca8] transition hover:bg-[#2c3849]"
          >
            ← Portal
          </Link>
          <h1 className="text-sm font-bold text-[#f4f1ea] sm:text-base">
            Transcribe Video YouTube
          </h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-[#f4f1ea] sm:text-3xl">
            Ubah Video YouTube Menjadi Teks
          </h2>
          <p className="mt-2 text-sm text-[#b5ad99]">
            Tempelkan link video YouTube di bawah ini untuk mengambil transkrip
            subtitle-nya secara otomatis.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/90 p-6 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 rounded-xl border border-[#3a4759] bg-[#171e28] px-4 py-3 text-sm text-[#f4f1ea] placeholder-[#8e8777] outline-none transition focus:border-[#d6cca8]"
            />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="rounded-xl border border-[#3a4759] bg-[#171e28] px-4 py-3 text-sm text-[#f4f1ea] outline-none focus:border-[#d6cca8]"
            >
              <option value="auto">Bahasa: Otomatis</option>
              <option value="id">Indonesia (id)</option>
              <option value="en">English (en)</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#d6cca8] px-6 py-3 text-sm font-semibold text-[#141a23] transition hover:bg-[#e3dac0] disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Transcribe"}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-400/50 bg-red-50 p-4 text-center text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Result */}
        {segments.length > 0 && (
          <div className="mt-8 space-y-6">
            {/* Automatic Summary Dropdown */}
            {summaryPoints.length > 0 && (
              <div>
                <button
                  onClick={() => setShowSummary(!showSummary)}
                  className="rounded-full border border-[#3a4759] bg-[#171e28] px-4 py-1.5 text-xs font-semibold text-[#d6cca8] transition hover:bg-[#2c3849]"
                >
                  {showSummary
                    ? "Tutup Rangkuman Otomatis ▲"
                    : "Lihat Rangkuman Otomatis ▼"}
                </button>
                {showSummary && (
                  <div className="mt-4 rounded-2xl border border-[#2e3a4b] bg-[#171e28]/90 p-5 shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#f4f1ea]">
                        Rangkuman Otomatis
                      </h3>
                      <button
                        onClick={handleCopySummary}
                        className="rounded-lg border border-[#3a4759] bg-[#1f2835] px-3 py-1.5 text-xs font-semibold text-[#d6cca8] transition hover:bg-[#2c3849]"
                      >
                        {copiedSummary ? "✓ Tersalin" : "Salin Rangkuman"}
                      </button>
                    </div>
                    <div className="space-y-3 text-justify text-sm leading-relaxed text-[#d6cca8]">
                      {summaryPoints.map((point, idx) => (
                        <p key={idx}>{point}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#b5ad99]">
                Bahasa terdeteksi:{" "}
                <strong className="text-[#f4f1ea] uppercase">
                  {detectedLang}
                </strong>{" "}
                • {segments.length} segmen
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-[#2e3a4b] bg-[#171e28] p-1 text-xs font-medium">
                  <button
                    onClick={() => setViewMode("raw")}
                    className={`rounded-md px-2.5 py-1 transition ${
                      viewMode === "raw"
                        ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                        : "text-[#b5ad99] hover:text-[#f4f1ea]"
                    }`}
                  >
                    Transkrip Asli
                  </button>
                  <button
                    onClick={() => setViewMode("clean")}
                    className={`rounded-md px-2.5 py-1 transition ${
                      viewMode === "clean"
                        ? "bg-[#d6cca8] text-[#141a23] font-semibold"
                        : "text-[#b5ad99] hover:text-[#f4f1ea]"
                    }`}
                  >
                    Transkrip Bersih
                  </button>
                </div>
                {viewMode === "raw" && (
                  <button
                    onClick={() => setShowSuggestions(!showSuggestions)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      showSuggestions
                        ? "border-[#d6cca8] bg-[#d6cca8] text-[#141a23]"
                        : "border-[#3a4759] bg-[#1f2835] text-[#d6cca8] hover:bg-[#283342]"
                    }`}
                  >
                    Saran Perbaikan: {showSuggestions ? "ON" : "OFF"}
                  </button>
                )}
                <div className="relative">
                  <button
                    onClick={() => setOpenCopyMenu(!openCopyMenu)}
                    className="rounded-lg border border-[#3a4759] bg-[#1f2835] px-4 py-2 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#283342]"
                  >
                    {copied ? "✓ Tersalin" : "Salin Teks ▼"}
                  </button>
                  {openCopyMenu && (
                    <div className="absolute right-0 z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-[#3a4759] bg-[#171e28] py-1 shadow-xl">
                      <button
                        onClick={() => handleCopy(false)}
                        className="block w-full px-3.5 py-2 text-left text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#283342]"
                      >
                        Salin Teks Saja
                      </button>
                      <button
                        onClick={() => handleCopy(true)}
                        className="block w-full px-3.5 py-2 text-left text-xs text-[#d6cca8] transition hover:bg-[#283342]"
                      >
                        Salin Teks + Waktu
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="max-h-[500px] space-y-3 overflow-y-auto rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/85 p-6 shadow-sm">
              {viewMode === "clean" ? (
                <div className="space-y-4 text-justify text-sm leading-relaxed text-[#f4f1ea]">
                  {cleanParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              ) : (
                segments.map((seg, i) => {
                  const suggestion = showSuggestions
                    ? getSegmentSuggestion(seg, segments[i + 1])
                    : null;
                  return (
                    <div key={i} className="flex gap-4 text-sm leading-relaxed">
                      <span className="shrink-0 font-mono text-xs text-[#b5ad99]">
                        {formatTime(seg.start)}
                      </span>
                      <div className="space-y-1">
                        <p className="text-[#f4f1ea]">{seg.text}</p>
                        {suggestion && (
                          <p className="rounded-lg border border-[#2e3a4b] bg-[#171e28]/90 px-3 py-1.5 text-xs text-[#d6cca8]">
                            <span className="font-semibold text-[#e5c17b]">
                              💡 Maksud:
                            </span>{" "}
                            {suggestion}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
