import { NextResponse } from "next/server";
import { searchMulti } from "@/lib/tmdb";
import {
  getSearchDiagnosticsSnapshot,
  recordSearchDiag,
} from "@/lib/search-diagnostics";

const RATE_WINDOW_MS = 10_000;
const RATE_MAX_REQUESTS = 30;
const ipHits = new Map();
const IS_DEV = process.env.NODE_ENV !== "production";

function isRateLimited(ip) {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    ipHits.set(ip, { windowStart: now, count: 1 });
    if (ipHits.size > 500) {
      const firstKey = ipHits.keys().next().value;
      if (firstKey) ipHits.delete(firstKey);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

export async function GET(request) {
  const t0 = Date.now();
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q") || "";
  const query = rawQuery.trim().replace(/\s+/g, " ").slice(0, 100);
  const page = Math.max(1, Math.min(20, Number(searchParams.get("page")) || 1));
  const isPreview = searchParams.get("preview") === "1";

  if (query.length < 2) {
    return NextResponse.json({ results: [], total_pages: 0 });
  }

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many search requests. Please slow down." },
      { status: 429 },
    );
  }

  recordSearchDiag("apiRequestsReceived", 1);

  try {
    const data = await searchMulti(query, page, request.signal);
    const filtered = (data.results || [])
      .filter((item) => item.media_type === "movie" || item.media_type === "tv")
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, isPreview ? 10 : 20);

    const results = filtered.map((item) =>
      isPreview
        ? {
            id: item.id,
            media_type: item.media_type,
            title: item.title || item.name,
            name: item.name || item.title,
            poster_path: item.poster_path,
            release_date:
              item.media_type === "movie" ? item.release_date : undefined,
            first_air_date:
              item.media_type === "tv" ? item.first_air_date : undefined,
            vote_average: item.vote_average,
          }
        : {
            id: item.id,
            media_type: item.media_type,
            title: item.title || item.name,
            name: item.name || item.title,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            release_date:
              item.media_type === "movie" ? item.release_date : undefined,
            first_air_date:
              item.media_type === "tv" ? item.first_air_date : undefined,
            vote_average: item.vote_average,
            popularity: item.popularity,
            overview: item.overview,
          },
    );

    const elapsedMs = Date.now() - t0;
    recordSearchDiag("apiTotalMs", elapsedMs);

    const headers = {
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=900",
    };
    if (IS_DEV) {
      headers["Server-Timing"] = `search;dur=${elapsedMs}`;
      headers["X-Search-Diag"] = JSON.stringify(getSearchDiagnosticsSnapshot());
    }

    return NextResponse.json(
      {
        results,
        total_pages: Math.min(data.total_pages || 1, 20),
      },
      { headers },
    );
  } catch (error) {
    if (error?.name === "AbortError" || request.signal?.aborted) {
      return new NextResponse(null, { status: 499 });
    }
    console.error("/api/tmdb/search error:", error.message);
    return NextResponse.json(
      { error: "Search service temporarily unavailable." },
      { status: 502 },
    );
  }
}
