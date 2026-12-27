import MovieDisplay from "@/components/display/MovieDisplay";
import MoviesTitle from "@/components/title/MoviesTitle";
import { getPopularMovies } from "@/lib/tmdb";

export async function getData(pageid) {
  const safePage = Math.max(Number(pageid) || 1, 1);
  const data = await getPopularMovies(safePage);
  return { data: data || [], pageid: safePage };
}

const PopularPage = async ({ params }) => {
  const resolvedParams = await params;
  const { data, pageid } = await getData(resolvedParams.pageid);
  return (
    <div className=" h-auto">
      <MoviesTitle />
      {/* <SearchBar />
      <HomeFilter /> */}
      <MovieDisplay movies={data} pageid={pageid} />
    </div>
  );
};
export default PopularPage;
