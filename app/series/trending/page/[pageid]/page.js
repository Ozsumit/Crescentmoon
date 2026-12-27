import TvDisplay from "@/components/display/TvDisplay";
import TvTitle from "@/components/title/TvTitle";
import { getTrendingMedia } from "@/lib/tmdb";

export async function getData(pageid) {
  const safePage = Math.max(Number(pageid) || 1, 1);
  const result = await getTrendingMedia("tv", "day", safePage);
  return { data: result?.results || [], pageid: safePage };
}

const TrendingPage = async ({ params }) => {
  const resolvedParams = await params;
  const { data, pageid } = await getData(resolvedParams.pageid);
  return (
    <div className=" h-auto">
      <TvTitle />
      {/* <SearchBar />
      <HomeFilter /> */}
      <TvDisplay series={data} pageid={pageid} />
    </div>
  );
};
export default TrendingPage;
