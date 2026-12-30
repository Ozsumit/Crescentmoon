import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton-surface rounded-md border border-border/20",
        className,
      )}
      {...props}
    />
  );
}

function PosterCardSkeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton-surface relative w-full aspect-[2/3] rounded-2xl border border-border/25",
        className,
      )}
    >
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background/50 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col gap-2 pointer-events-none">
        <div className="h-3.5 w-2/3 rounded-sm bg-secondary/70" />
        <div className="flex items-center justify-between">
          <div className="h-2.5 w-1/3 rounded-sm bg-secondary/50" />
          <div className="h-2.5 w-7 rounded-sm bg-secondary/50" />
        </div>
      </div>
    </div>
  );
}

export { Skeleton, PosterCardSkeleton };
