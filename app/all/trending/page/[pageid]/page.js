import HomeDisplay from "@/components/display/HomeDisplay";
import { getTrendingAll } from "@/lib/tmdb";

export async function getData(pageid) {
  const safePage = Math.max(Number(pageid) || 1, 1);
  const data = await getTrendingAll("day", safePage);
  return { data: data || [], pageid: safePage };
}

const AllTrending = async ({ params }) => {
  const resolvedParams = await params;
  const { data, pageid } = await getData(resolvedParams.pageid);
  return (
    <div className=" h pt-8">
      {/* <Title /> */}
      {/* <SpotlightCarousel /> */}
      {/* <SearchBar />
      <HomeFilter /> */}
      <HomeDisplay movies={data} pageid={pageid} />
    </div>
  );
};
export default AllTrending;
