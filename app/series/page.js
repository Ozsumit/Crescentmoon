export const revalidate = 1800;

import TvClient from "./TvClient";
import { getTrendingMedia } from "@/lib/tmdb";

async function getData() {
  try {
    const data = await getTrendingMedia("tv", "day", 1);
    return data?.results || [];
  } catch (error) {
    console.error("Failed to fetch trending series:", error.message);
    return [];
  }
}

const Series = async () => {
  const seriesData = await getData();

  return <TvClient series={seriesData} />;
};

export default Series;
