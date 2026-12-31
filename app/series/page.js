export const revalidate = 1800;

import TvClient from "./TvClient";
import {
  getTrendingMedia,
  discoverMedia,
  getJustPremieredSeries,
} from "@/lib/tmdb";
import { getSiteConfig } from "@/lib/site-config";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Browse TV Series",
  description:
    "Explore trending and newly premiered TV shows by genre, language, and streaming catalogue on Cmoon.",
  path: "/series",
});

async function getData(searchParams) {
  const genre = String(searchParams?.genre || "").replace(/[^0-9,]/g, "");
  const provider = String(searchParams?.provider || "").replace(/[^0-9|,]/g, "");
  const lang = String(searchParams?.lang || "").replace(/[^a-zA-Z-]/g, "").slice(0, 8);
  const sort = String(searchParams?.sort || "");
  const gte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.gte || ""))
    ? String(searchParams.gte)
    : "";
  const lte = /^\d{4}-\d{2}-\d{2}$/.test(String(searchParams?.lte || ""))
    ? String(searchParams.lte)
    : "";
  const label = String(searchParams?.label || "").trim().slice(0, 60);
  const currentPage = Math.min(Math.max(Number(searchParams?.page) || 1, 1), 500);
  const hasFilter = Boolean(genre || provider || lang || gte || lte || sort === "premiered");

  const siteConfig = await getSiteConfig().catch(() => null);
  const adminProviders = (
    siteConfig?.homepage?.discovery?.services?.items || []
  ).filter((item) => item && item.visible !== false && item.providerId);

  try {
    if (sort === "premiered") {
      const series = await getJustPremieredSeries(90, currentPage);
      return {
        series,
        filterLabel: label || "Just Premiered",
        currentPage,
        totalPages: 10,
        hasFilter: true,
        adminProviders,
        activeProvider: provider,
      };
    }
    if (hasFilter) {
      const data = await discoverMedia({
        mediaType: "tv",
        page: currentPage,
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
        currentPage,
        totalPages: Math.min(Math.max(Number(data?.total_pages) || 1, 1), 500),
        hasFilter: true,
        adminProviders,
        activeProvider: provider,
      };
    }
    const data = await getTrendingMedia("tv", "day", currentPage);
    return {
      series: data?.results || [],
      filterLabel: "",
      currentPage,
      totalPages: Math.min(Math.max(Number(data?.total_pages) || 10, 1), 10),
      hasFilter: false,
      adminProviders,
      activeProvider: "",
    };
  } catch (error) {
    console.error("Failed to fetch series:", error.message);
    return {
      series: [],
      filterLabel: label,
      currentPage,
      totalPages: 1,
      hasFilter,
      adminProviders,
      activeProvider: provider,
    };
  }
}

const Series = async ({ searchParams }) => {
  const resolved = await searchParams;
  const {
    series,
    filterLabel,
    currentPage,
    totalPages,
    hasFilter,
    adminProviders,
    activeProvider,
  } = await getData(resolved);

  return (
    <TvClient
      series={series}
      filterLabel={filterLabel}
      pageid={currentPage}
      totalPages={totalPages}
      hasFilter={hasFilter}
      providers={adminProviders}
      activeProvider={activeProvider}
    />
  );
};

export default Series;
