"use client";

import TvDisplay from "@/components/display/TvDisplay";

const TvClient = ({ series, filterLabel = "" }) => {
  return (
    <div className="h-auto pt-16">
      <TvDisplay series={series} filterLabel={filterLabel} />
    </div>
  );
};

export default TvClient;
