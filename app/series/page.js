export const revalidate = 1800;

import TvClient from "./TvClient";
import {
  getTrendingMedia,
  discoverMedia,
  getJustPremieredSeries,
} from "@/lib/tmdb";

async function getData(searchParams) {
  const genre = String(searchParams?.genre || "").replace(/[^0-9,]/g, "");
  const provider = String(searchParams?.provider || "").replace(/[^0-9|]/g, "");
  const lang = String(searchParams?.lang || "").replace(/[^a-zA-Z-]/g, "").slice(0, 8);
  const sort = String(searchParams?.sort || "");
  const gte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.gte || ""))
    ? String(searchParams.gte)
    : "";
  const lte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.lte || ""))
    ? String(searchParams.lte)
    : "";
  const label = String(searchParams?.label || "").trim().slice(0, 60);
  const hasFilter = Boolean(genre || provider || lang || gte || lte || sort === "premiered");

  try {
    if (sort === "premiered") {
      const series = await getJustPremieredSeries(90, 1);
      return { series, filterLabel: label || "Just Premiered" };
    }
    if (hasFilter) {
      const data = await discoverMedia({
        mediaType: "tv",
        page: 1,
        genres: genre,
        providers: provider,
        language: lang,
        releaseGte: gte,
        releaseLte: lte,
        voteCountGte: gte ? 30 : 0,
        sortBy: gte ? "vote_average.desc" : "popularity.desc",
      });
      return {
        series: (data?.results || []).map((s) => ({ ...s, media_type: "tv" })),
        filterLabel: label || "Filtered TV Series",
      };
    }
    const data = await getTrendingMedia("tv", "day", 1);
    return { series: data?.results || [], filterLabel: "" };
  } catch (error) {
    console.error("Failed to fetch series:", error.message);
    return { series: [], filterLabel: label };
  }
}

const Series = async ({ searchParams }) => {
  const resolved = await searchParams;
  const { series, filterLabel } = await getData(resolved);

  return <TvClient series={series} filterLabel={filterLabel} />;
};

export default Series;
