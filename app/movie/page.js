export const revalidate = 1800;

import MoviesClient from "./MoviesClient";
import { getPopularMovies, discoverMedia } from "@/lib/tmdb";

async function getData(searchParams) {
  const genre = String(searchParams?.genre || "").replace(/[^0-9,]/g, "");
  const provider = String(searchParams?.provider || "").replace(/[^0-9|]/g, "");
  const lang = String(searchParams?.lang || "").replace(/[^a-zA-Z-]/g, "").slice(0, 8);
  const maxRuntime = Math.min(Math.max(Number(searchParams?.maxRuntime) || 0, 0), 300);
  const gte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.gte || ""))
    ? String(searchParams.gte)
    : "";
  const lte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.lte || ""))
    ? String(searchParams.lte)
    : "";
  const label = String(searchParams?.label || "").trim().slice(0, 60);
  const currentPage = Math.min(Math.max(Number(searchParams?.page) || 1, 1), 500);
  const hasFilter = Boolean(genre || provider || lang || maxRuntime || gte || lte);

  try {
    if (hasFilter) {
      const data = await discoverMedia({
        mediaType: "movie",
        page: currentPage,
        genres: genre,
        providers: provider,
        language: lang,
        maxRuntime,
        releaseGte: gte,
        releaseLte: lte,
        voteCountGte: gte || maxRuntime ? 50 : 0,
        sortBy: gte ? "vote_average.desc" : "popularity.desc",
      });
      return {
        movies: (data?.results || []).map((m) => ({ ...m, media_type: "movie" })),
        filterLabel: label || "Filtered Movies",
        currentPage,
        totalPages: Math.min(Math.max(Number(data?.total_pages) || 1, 1), 500),
        hasFilter: true,
      };
    }
    const movies = await getPopularMovies(currentPage);
    return {
      movies,
      filterLabel: "",
      currentPage,
      totalPages: 10,
      hasFilter: false,
    };
  } catch (error) {
    console.error("Failed to fetch movies:", error.message);
    return {
      movies: [],
      filterLabel: label,
      currentPage,
      totalPages: 1,
      hasFilter,
    };
  }
}

const Movies = async ({ searchParams }) => {
  const resolved = await searchParams;
  const { movies, filterLabel, currentPage, totalPages, hasFilter } =
    await getData(resolved);

  return (
    <MoviesClient
      movies={movies}
      filterLabel={filterLabel}
      pageid={currentPage}
      totalPages={totalPages}
      hasFilter={hasFilter}
    />
  );
};

export default Movies;
