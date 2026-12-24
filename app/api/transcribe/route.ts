import { NextRequest, NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.searchParams.has("v")) {
      return parsed.searchParams.get("v");
    }
    const match = parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { url, lang = "auto" } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Masukkan link video YouTube yang valid." },
        { status: 400 }
      );
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: "Format link YouTube tidak dikenali." },
        { status: 400 }
      );
    }

    const transcript = await YoutubeTranscript.fetchTranscript(
      videoId,
      lang !== "auto" ? { lang } : undefined
    );

    if (!transcript || transcript.length === 0) {
      return NextResponse.json(
        {
          error:
            "Video ini tidak memiliki subtitle/transkrip (CC) yang tersedia.",
        },
        { status: 404 }
      );
    }

    const segments = transcript.map((item) => ({
      start: item.offset / 1000,
      text: item.text.replace(/\n/g, " ").trim(),
    }));

    return NextResponse.json({
      videoId,
      language: lang === "auto" ? "auto" : lang,
      segments,
      fullText: segments.map((s) => s.text).join(" "),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memproses transkrip.";
    return NextResponse.json(
      {
        error: message.includes("Transcript is disabled")
          ? "Subtitle/transkrip dinonaktifkan pada video ini."
          : "Gagal mengambil transkrip video YouTube. Pastikan video memiliki subtitle (CC).",
      },
      { status: 500 }
    );
  }
}
