import React from "react";
import Link from "next/link";
import { Clock } from "lucide-react";

const EpisodeListCard = ({ episode, seriesId, seasonNumber }) => {
  const episodeLink = `/series/${seriesId}/season/${seasonNumber}/${episode.episode_number}`;
  //   /series/${seriesId}/season/${season_number}/${episode_number}
  const imageUrl = episode.still_path
    ? `https://image.tmdb.org/t/p/w500${episode.still_path}`
    : "https://via.placeholder.com/500x300?text=No+Image";

  return (
    <div className="bg-card/50 rounded-lg overflow-hidden shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-2xl border border-border">
      <Link
        href={episodeLink}
        className="flex flex-row items-center gap-3 sm:gap-4 p-2.5 sm:p-3 w-full transition-colors hover:bg-foreground/5"
      >
          <div className="relative w-24 sm:w-32 aspect-square flex-shrink-0">
            <img
              src={imageUrl}
              alt={episode.name || `Episode ${episode.episode_number}`}
              className="w-full h-full object-cover rounded-lg"
              loading="lazy"
            />
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-background/60 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[10px] sm:text-xs text-foreground backdrop-blur-md whitespace-nowrap">
              S{seasonNumber} E{episode.episode_number}
            </div>
          </div>
          <div className="flex-grow min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-foreground hover:text-primary transition-colors truncate">
              {episode.episode_number}.{" "}
              {episode.name || `Episode ${episode.episode_number}`}
            </h3>
            {episode.runtime && (
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{episode.runtime} min</span>
              </div>
            )}
            {episode.overview && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                {episode.overview}
              </p>
            )}
          </div>
      </Link>
    </div>
  );
};

export default EpisodeListCard;
