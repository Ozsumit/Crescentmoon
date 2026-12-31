"use client";

import TvDisplay from "@/components/display/TvDisplay";

const TvClient = ({
  series,
  filterLabel = "",
  pageid = 1,
  totalPages = 10,
  hasFilter = false,
  providers = [],
  activeProvider = "",
}) => {
  return (
    <div className="h-auto pt-16">
      <TvDisplay
        series={series}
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

export default TvClient;
