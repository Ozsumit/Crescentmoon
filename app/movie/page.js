export const revalidate = 1800;

import MoviesClient from "./MoviesClient";
import { getPopularMovies } from "@/lib/tmdb";

async function getData() {
  try {
    return await getPopularMovies(1);
  } catch (error) {
    console.error("Failed to fetch popular movies:", error.message);
    return [];
  }
}

const Movies = async () => {
  const moviedata = await getData();

  return <MoviesClient movies={moviedata} />;
};

export default Movies;
