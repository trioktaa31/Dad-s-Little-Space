"use client";

import React, { useState } from "react";
import Link from "next/link";
import Tesseract from "tesseract.js";

export default function OcrPage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [lang, setLang] = useState("ind");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Membaca teks dari gambar...");
  const [resultText, setResultText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedClean, setCopiedClean] = useState(false);

  const cleanAndJoinOcrText = (raw: string): string => {
    if (!raw.trim()) return "";
    const lines = raw.split(/\r?\n/);
    const paragraphs: string[] = [];
    let current = "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        if (current) {
          paragraphs.push(current);
          current = "";
        }
        continue;
      }

      if (trimmed.startsWith("--- Halaman")) {
        if (current) {
          paragraphs.push(current);
          current = "";
        }
        paragraphs.push(trimmed);
        continue;
      }

      if (!current) {
        current = trimmed;
      } else if (/[.!?:]$/.test(current)) {
        paragraphs.push(current);
        current = trimmed;
      } else {
        // Join broken mid-sentence line break
        current = `${current} ${trimmed}`;
      }
    }
    if (current) paragraphs.push(current);

    const ocrWordFixes: Array<[RegExp, string]> = [
      [/\bmempicarakan\b/gi, "membicarakan"],
      [/\bpyendidi\s*kun\b|\bpendidi\s*kun\b|\bpendidikon\b/gi, "Pendidikan"],
      [/\bmaterai\b|\bmoterai\b/gi, "Materi"],
      [/\bkewarganegaran\b/gi, "kewarganegaraan"],
      [/\bpemerintan\b|\bpemerintoh\b/gi, "pemerintah"],
      [/\bmasyarakot\b|\bmasyarakal\b/gi, "masyarakat"],
      [/\bindonesla\b|\bindones1a\b/gi, "Indonesia"],
      [/\btentong\b|\btentang\b/gi, "tentang"],
      [/\bdengon\b|\bdengan\b/gi, "dengan"],
      [/\buntok\b|\buntak\b/gi, "untuk"],
      [/\byang\b|\byong\b/gi, "yang"],
    ];

    return paragraphs
      .map((p) => {
        let cleaned = p
          .replace(/\s+([.,!?;:])/g, "$1")
          .replace(/\s{2,}/g, " ")
          .replace(/\|/g, "I")
          .trim();
        for (const [pattern, replacement] of ocrWordFixes) {
          cleaned = cleaned.replace(pattern, replacement);
        }
        return cleaned;
      })
      .join("\n\n");
  };

  const cleanedSuggestion = cleanAndJoinOcrText(resultText);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setResultText("");
    setProgress(0);
    setFileName(file.name);

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setImagePreview(null);
      await runPdfOcr(file, lang);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setImagePreview(dataUrl);
      runOcr(dataUrl, lang);
    };
    reader.readAsDataURL(file);
  };

  const runPdfOcr = async (file: File, targetLang: string) => {
    setLoading(true);
    setError("");
    setProgress(0);
    setStatusText("Memproses file PDF...");

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPages = pdf.numPages;
      const pageTexts: string[] = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        setStatusText(`Membaca halaman ${pageNum} dari ${totalPages}...`);
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const embeddedText = textContent.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .trim();

        if (embeddedText.length > 20) {
          pageTexts.push(`--- Halaman ${pageNum} ---\n${embeddedText}`);
          setProgress(Math.round((pageNum / totalPages) * 100));
        } else {
          // Scanned PDF page: render to canvas and run Tesseract OCR
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            const { data } = await Tesseract.recognize(canvas, targetLang);
            pageTexts.push(`--- Halaman ${pageNum} ---\n${data.text.trim()}`);
          }
          setProgress(Math.round((pageNum / totalPages) * 100));
        }
      }

      setResultText(pageTexts.join("\n\n"));
    } catch {
      setError("Gagal membaca file PDF. Pastikan file tidak rusak atau terkunci.");
    } finally {
      setLoading(false);
    }
  };

  const runOcr = async (imageSrc: string, targetLang: string) => {
    setLoading(true);
    setError("");
    setProgress(0);
    setStatusText("Membaca teks dari gambar...");

    try {
      const { data } = await Tesseract.recognize(imageSrc, targetLang, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setProgress(Math.round(m.progress * 100));
          }
        },
      });
      setResultText(data.text.trim());
    } catch {
      setError("Gagal membaca teks dari gambar. Pastikan foto cukup jelas.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!resultText) return;
    await navigator.clipboard.writeText(resultText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyClean = async () => {
    if (!cleanedSuggestion) return;
    await navigator.clipboard.writeText(cleanedSuggestion);
    setCopiedClean(true);
    setTimeout(() => setCopiedClean(false), 2000);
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
            Foto Buku ke Teks (OCR)
          </h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-[#f4f1ea] sm:text-3xl">
            Ubah Foto Tulisan Buku Menjadi Teks
          </h2>
          <p className="mt-2 text-sm text-[#b5ad99]">
            Unggah atau foto halaman buku, lalu teksnya akan otomatis diubah
            menjadi tulisan ketikan yang siap disalin.
          </p>
        </div>

        {/* Upload & Language Controls */}
        <div className="rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/90 p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex flex-1 cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#54657d] bg-[#171e28] px-4 py-4 text-sm font-medium text-[#d6cca8] transition hover:border-[#d6cca8] hover:bg-[#1f2835]">
              <span>📷 Pilih Foto atau File PDF</span>
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <select
              value={lang}
              onChange={(e) => {
                const newLang = e.target.value;
                setLang(newLang);
                if (imagePreview) {
                  runOcr(imagePreview, newLang);
                }
              }}
              className="rounded-xl border border-[#3a4759] bg-[#171e28] px-4 py-3.5 text-sm text-[#f4f1ea] outline-none focus:border-[#d6cca8]"
            >
              <option value="ind">Bahasa: Indonesia</option>
              <option value="ind+eng">Indonesia + Inggris</option>
              <option value="eng">English</option>
              <option value="ara">Arab</option>
            </select>
          </div>

          {fileName && !imagePreview && (
            <div className="mt-5 rounded-xl border border-[#2e3a4b] bg-[#171e28] px-4 py-3 text-center text-xs text-[#d6cca8]">
              📄 File dipilih: <strong>{fileName}</strong>
            </div>
          )}

          {imagePreview && (
            <div className="mt-6 flex justify-center">
              <img
                src={imagePreview}
                alt="Preview foto buku"
                className="max-h-72 rounded-xl border border-[#2e3a4b] object-contain"
              />
            </div>
          )}

          {loading && (
            <div className="mt-6">
              <div className="mb-1.5 flex justify-between text-xs text-[#b5ad99]">
                <span>{statusText}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#171e28]">
                <div
                  className="h-full bg-[#d6cca8] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-400/50 bg-red-50 p-4 text-center text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Result */}
        {resultText && !loading && (
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#b5ad99]">
                Hasil Teks (bisa diedit langsung sebelum disalin)
              </span>
              <button
                onClick={handleCopy}
                className="rounded-lg border border-[#3a4759] bg-[#1f2835] px-4 py-2 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#283342]"
              >
                {copied ? "✓ Teks Tersalin" : "Salin Teks"}
              </button>
            </div>
            <textarea
              value={resultText}
              onChange={(e) => setResultText(e.target.value)}
              rows={8}
              className="w-full rounded-2xl border border-[#2e3a4b] bg-[#1f2835]/85 p-5 text-sm leading-relaxed text-[#f4f1ea] outline-none focus:border-[#d6cca8]"
            />

            {cleanedSuggestion && (
              <div className="mt-6 rounded-2xl border border-[#3a4759] bg-[#171e28]/90 p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#e5c17b] sm:text-sm">
                    💡 Saran Teks Rapi (Kalimat Disambung)
                  </h3>
                  <button
                    onClick={handleCopyClean}
                    className="rounded-lg border border-[#3a4759] bg-[#1f2835] px-3 py-1.5 text-xs font-semibold text-[#d6cca8] transition hover:bg-[#283342]"
                  >
                    {copiedClean ? "✓ Tersalin" : "Salin Teks Rapi"}
                  </button>
                </div>
                <div className="space-y-3 text-justify text-sm leading-relaxed text-[#d6cca8]">
                  {cleanedSuggestion.split(/\n\n+/).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
