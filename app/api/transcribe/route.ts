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

    let segments: Array<{ start: number; text: string }> = [];

    try {
      const transcript = await YoutubeTranscript.fetchTranscript(
        videoId,
        lang !== "auto" ? { lang } : undefined
      );
      if (transcript && transcript.length > 0) {
        segments = transcript.map((item) => ({
          start: item.offset / 1000,
          text: item.text.replace(/\n/g, " ").trim(),
        }));
      }
    } catch {
      // Fallback for cloud/Vercel IPs where youtube.com/watch is blocked
    }

    if (segments.length === 0) {
      const playerRes = await fetch(
        "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            context: {
              client: {
                clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
                clientVersion: "2.0",
              },
              thirdParty: {
                embedUrl: "https://www.youtube.com/",
              },
            },
            videoId,
          }),
        }
      );

      if (playerRes.ok) {
        const playerData = await playerRes.json();
        const tracks: Array<{ baseUrl: string; languageCode: string }> =
          playerData?.captions?.playerCaptionsTracklistRenderer
            ?.captionTracks || [];
        if (tracks.length > 0) {
          let track = tracks[0];
          if (lang !== "auto") {
            const pref = tracks.find((t) =>
              t.languageCode.toLowerCase().startsWith(lang.toLowerCase())
            );
            if (pref) track = pref;
          }
          const xmlRes = await fetch(track.baseUrl);
          if (xmlRes.ok) {
            const xml = await xmlRes.text();
            const regex = /<text start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g;
            let match;
            while ((match = regex.exec(xml)) !== null) {
              const text = match[2]
                .replace(/&amp;/g, "&")
                .replace(/&lt;/g, "<")
                .replace(/&gt;/g, ">")
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/\n/g, " ")
                .trim();
              if (text) {
                segments.push({ start: parseFloat(match[1]), text });
              }
            }
          }
        }
      }
    }

    if (segments.length === 0) {
      return NextResponse.json(
        {
          error:
            "Video ini tidak memiliki subtitle/transkrip (CC) yang tersedia atau dibatasi oleh YouTube.",
        },
        { status: 404 }
      );
    }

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
