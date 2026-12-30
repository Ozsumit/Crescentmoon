import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, Film, Star, Tv } from "lucide-react";

function formatVotes(count) {
  const num = Number(count);
  if (!num || Number.isNaN(num)) return null;
  if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1)}k`;
  return String(num);
}

function LeaderboardColumn({ title, icon: Icon, items = [], type, limit = 6 }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="rounded-2xl bg-card border border-border/70 p-4 sm:p-6">
      <div className="flex items-center justify-between border-b border-border/70 pb-3.5 mb-4">
        <div className="flex items-center gap-2">
          <Icon size={16} className="text-primary" />
          <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
            {title}
          </h3>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
          Score / 10
        </span>
      </div>

      <ol className="space-y-2.5">
        {items.slice(0, limit).map((item, idx) => {
          const isTv = type === "tv";
          const name = item.title || item.name || "Untitled";
          const year = (item.release_date || item.first_air_date || "").slice(
            0,
            4,
          );
          const score = Number(item.vote_average || 0);
          const percent = Math.min(Math.max((score / 10) * 100, 0), 100);
          const votes = formatVotes(item.vote_count);
          const href = isTv ? `/series/${item.id}` : `/movie/${item.id}`;
          const poster = item.poster_path
            ? `https://image.tmdb.org/t/p/w154${item.poster_path}`
            : null;

          return (
            <li key={`${type}-${item.id}`}>
              <Link
                href={href}
                className="group flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-secondary/60 transition-colors"
              >
                <span className="w-6 shrink-0 text-center font-mono text-xs font-bold text-muted-foreground tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>

                <div className="relative shrink-0 w-9 aspect-[2/3] rounded-md overflow-hidden bg-muted border border-border/40">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={name}
                      fill
                      loading="lazy"
                      sizes="36px"
                      className="object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                      {name}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 font-mono text-xs font-bold text-foreground tabular-nums">
                      <Star size={11} className="fill-primary text-primary" />
                      {score.toFixed(1)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary/80"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-mono text-muted-foreground tabular-nums">
                      {[year, votes ? `${votes} votes` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function RatingsBoard({
  movies = [],
  series = [],
  title = "Highest Rated",
  description = "Community Ratings",
  itemLimit = 6,
}) {
  if (movies.length === 0 && series.length === 0) return null;

  return (
    <section className="w-full py-10 sm:py-14 px-4 sm:px-6 md:px-12 lg:px-16">
      <div className="max-w-[2400px] mx-auto">
        <div className="space-y-1 border-b border-border pb-5 mb-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary/80">
            <Award size={13} />
            <span>{description}</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            {title}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <LeaderboardColumn
            title="Top Rated Films"
            icon={Film}
            items={movies}
            type="movie"
            limit={itemLimit}
          />
          <LeaderboardColumn
            title="Top Rated Series"
            icon={Tv}
            items={series}
            type="tv"
            limit={itemLimit}
          />
        </div>
      </div>
    </section>
  );
}
