import { NextResponse } from "next/server";
import {
  discoverMedia,
  getTrendingAll,
  getTopRatedMovies,
  tmdbFetch,
} from "@/lib/tmdb";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "discover";
  const type = searchParams.get("type") === "tv" ? "tv" : "movie";
  const page = Math.max(1, Math.min(500, Number(searchParams.get("page")) || 1));
  const genres = (searchParams.get("genres") || "").replace(/[^0-9,]/g, "");
  const providers = (searchParams.get("providers") || "").replace(/[^0-9|,]/g, "");
  const language = (searchParams.get("lang") || "").replace(/[^a-zA-Z-]/g, "").slice(0, 8);
  const maxRuntime = Math.min(Math.max(Number(searchParams.get("maxRuntime")) || 0, 0), 300);
  const releaseGte = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get("gte") || "")
    ? searchParams.get("gte")
    : "";
  const releaseLte = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get("lte") || "")
    ? searchParams.get("lte")
    : "";
  const sortBy = [
    "popularity.desc",
    "vote_average.desc",
    "primary_release_date.desc",
    "first_air_date.desc",
  ].includes(searchParams.get("sort"))
    ? searchParams.get("sort")
    : "popularity.desc";
  const voteCountGte = Math.min(Math.max(Number(searchParams.get("minVotes")) || 0, 0), 5000);
  const id = (searchParams.get("id") || "").replace(/[^0-9]/g, "");

  try {
    if (mode === "trending_all") {
      const results = await getTrendingAll("day", page);
      return NextResponse.json(
        { results, total_pages: 10 },
        {
          headers: {
            "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
          },
        },
      );
    }

    if (mode === "trending_week") {
      const results = await getTrendingAll("week", page);
      return NextResponse.json(
        { results, total_pages: 10 },
        {
          headers: {
            "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
          },
        },
      );
    }

    if (mode === "top_rated") {
      const results = await getTopRatedMovies(page);
      return NextResponse.json(
        { results, total_pages: 10 },
        {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
          },
        },
      );
    }

    if (mode === "recommendations" && id) {
      const data = await tmdbFetch(`/${type}/${id}/recommendations`, { page }, 3600);
      return NextResponse.json(
        { results: data.results || [], total_pages: data.total_pages || 1 },
        {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
          },
        },
      );
    }

    const data = await discoverMedia({
      mediaType: type,
      page,
      genres,
      providers,
      language,
      maxRuntime,
      releaseGte,
      releaseLte,
      sortBy,
      voteCountGte,
    });

    const results = (data.results || []).map((item) => ({
      id: item.id,
      media_type: type,
      title: type === "movie" ? item.title : item.name,
      name: type === "tv" ? item.name : undefined,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      release_date: type === "movie" ? item.release_date : undefined,
      first_air_date: type === "tv" ? item.first_air_date : undefined,
      vote_average: item.vote_average,
      popularity: item.popularity,
      overview: item.overview,
    }));

    return NextResponse.json(
      {
        results,
        total_pages: Math.min(data.total_pages || 1, 500),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        },
      },
    );
  } catch (error) {
    console.error("/api/tmdb/discover error:", error.message);
    return NextResponse.json(
      { error: "Unable to load content." },
      { status: 502 },
    );
  }
}
