"use client";

import MovieDisplay from "@/components/display/MovieDisplay";

const MoviesClient = ({
  movies,
  filterLabel = "",
  pageid = 1,
  totalPages = 10,
  hasFilter = false,
  providers = [],
  activeProvider = "",
}) => {
  return (
    <div className="pt-16 h-auto">
      <MovieDisplay
        movies={movies}
        filterLabel={filterLabel}
        pageid={pageid}
        totalPages={totalPages}
        hasFilter={hasFilter}
        providers={providers}
        activeProvider={activeProvider}
      />
    </div>
  );
};

export default MoviesClient;
