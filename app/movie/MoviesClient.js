"use client";

import MovieDisplay from "@/components/display/MovieDisplay";

const MoviesClient = ({ movies, filterLabel = "" }) => {
  return (
    <div className="pt-16 h-auto">
      <MovieDisplay movies={movies} filterLabel={filterLabel} />
    </div>
  );
};

export default MoviesClient;
