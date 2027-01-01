import { NextResponse } from "next/server";
import { tmdbFetch, getMediaVideosAndLogo } from "@/lib/tmdb";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "tv" ? "tv" : "movie";
  const id = (searchParams.get("id") || "").replace(/[^0-9]/g, "");
  const kind = searchParams.get("kind") || "videos_logo";
  const season = searchParams.get("season")?.replace(/[^0-9]/g, "");

  if (!id) {
    return NextResponse.json({ error: "Missing media id" }, { status: 400 });
  }

  try {
    let payload;
    if (kind === "videos_logo") {
      payload = await getMediaVideosAndLogo(type, id);
    } else if (kind === "videos") {
      const data = await tmdbFetch(`/${type}/${id}/videos`, {}, 86400);
      const trailer = data.results?.find(
        (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"),
      );
      payload = { trailerKey: trailer?.key || null, results: data.results || [] };
    } else if (kind === "season" && type === "tv" && season) {
      payload = await tmdbFetch(`/tv/${id}/season/${season}`, {}, 3600);
    } else if (kind === "similar") {
      payload = await tmdbFetch(`/${type}/${id}/similar`, { page: 1 }, 3600);
    } else if (kind === "tv_meta" && type === "tv") {
      const [tv, similar, videos] = await Promise.all([
        tmdbFetch(`/tv/${id}`, {}, 3600),
        tmdbFetch(`/tv/${id}/similar`, { page: 1 }, 3600).catch(() => ({ results: [] })),
        tmdbFetch(`/tv/${id}/videos`, {}, 86400).catch(() => ({ results: [] })),
      ]);
      payload = { tv, similar: similar.results || [], videos: videos.results || [] };
    } else if (kind === "movie_meta" && type === "movie") {
      const [similar, videos] = await Promise.all([
        tmdbFetch(`/movie/${id}/similar`, { page: 1 }, 3600).catch(() => ({ results: [] })),
        tmdbFetch(`/movie/${id}/videos`, {}, 86400).catch(() => ({ results: [] })),
      ]);
      payload = { similar: similar.results || [], videos: videos.results || [] };
    } else if (kind === "season_extras" && type === "tv" && season) {
      const [credits, reviews] = await Promise.all([
        tmdbFetch(`/tv/${id}/season/${season}/credits`, {}, 3600).catch(() => ({ cast: [] })),
        tmdbFetch(`/tv/${id}/reviews`, {}, 3600).catch(() => ({ results: [] })),
      ]);
      payload = { cast: credits.cast || [], reviews: reviews.results || [] };
    } else {
      payload = await tmdbFetch(`/${type}/${id}`, {}, 3600);
    }

    const isLongCache = kind === "videos_logo" || kind === "videos";
    const cacheHeader = isLongCache
      ? "public, s-maxage=86400, stale-while-revalidate=604800"
      : "public, s-maxage=3600, stale-while-revalidate=7200";

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": cacheHeader,
      },
    });
  } catch (error) {
    console.error("/api/tmdb/details error:", error.message);
    return NextResponse.json(
      { error: "Unable to fetch media details." },
      { status: 502 },
    );
  }
}
