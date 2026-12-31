"use client";

import React from "react";
import { Github, Twitter, Instagram, Mail, Globe } from "lucide-react";

const SOCIAL_ICON_MAP = {
  github: { Icon: Github, label: "GitHub" },
  x: { Icon: Twitter, label: "X / Twitter" },
  instagram: { Icon: Instagram, label: "Instagram" },
  email: { Icon: Mail, label: "Email" },
};

export default function TeamShowcase({ team, compact = false }) {
  const members = (team?.members || [])
    .filter((m) => m.active !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const eyebrow = team?.eyebrow || "The Team";
  const title = team?.title || "One mind. Many hats.";
  const subtitle = team?.subtitle || "";
  const description = team?.description || "";
  const layout = team?.layout || "cards";
  const cols = Number(team?.columns) || 2;

  const gridColsClass =
    cols === 1
      ? "grid-cols-1"
      : cols === 3
        ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 md:grid-cols-2";

  if (members.length === 0) return null;

  return (
    <div className={compact ? "max-w-5xl" : "max-w-5xl mx-auto"}>
      <div className={compact ? "mb-6" : "mb-10 sm:mb-14"}>
        {eyebrow && (
          <div className="flex items-center gap-3 mb-4">
            <span className="w-10 h-[1px] bg-foreground/70" />
            <span className="text-[11px] font-mono font-semibold tracking-widest uppercase text-muted-foreground">
              {eyebrow}
            </span>
          </div>
        )}
        <h2
          className={`font-display font-bold tracking-tight text-foreground leading-[0.98] ${
            compact
              ? "text-2xl sm:text-3xl"
              : "text-4xl sm:text-5xl md:text-6xl"
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-3 text-base sm:text-lg text-muted-foreground max-w-2xl">
            {subtitle}
          </p>
        )}
        {description && (
          <p className="mt-2 text-sm text-muted-foreground/90 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>

      <div className={`grid ${gridColsClass} gap-5 sm:gap-6`}>
        {members.map((member) => {
          const socialEntries = Object.entries(member.socials || {}).filter(
            ([key, url]) => url && SOCIAL_ICON_MAP[key],
          );

          if (layout === "minimal") {
            return (
              <div
                key={member.id}
                className="flex items-start gap-4 py-4 border-t border-border"
              >
                {member.imageUrl ? (
                  <img
                    src={member.imageUrl}
                    alt={member.name}
                    loading="lazy"
                    className="w-14 h-14 rounded-full object-cover border border-border bg-muted shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-muted border border-border flex items-center justify-center text-sm font-bold text-muted-foreground shrink-0">
                    {(member.name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {member.name}
                    </h3>
                    {member.badge && (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
                        {member.badge}
                      </span>
                    )}
                  </div>
                  {member.role && (
                    <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mt-0.5">
                      {member.role}
                    </p>
                  )}
                  {member.bio && (
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                      {member.bio}
                    </p>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={member.id}
              className={`flex flex-col ${
                layout === "spotlight" ? "sm:flex-row" : ""
              } gap-5 bg-card p-5 sm:p-7 rounded-2xl border border-border shadow-sm`}
            >
              {member.imageUrl ? (
                <img
                  src={member.imageUrl}
                  alt={member.name}
                  loading="lazy"
                  className={`${
                    layout === "spotlight"
                      ? "w-28 h-28 md:w-36 md:h-36"
                      : "w-20 h-20"
                  } rounded-full object-cover border border-border bg-muted shrink-0`}
                />
              ) : (
                <div
                  className={`${
                    layout === "spotlight"
                      ? "w-28 h-28 md:w-36 md:h-36 text-3xl"
                      : "w-20 h-20 text-xl"
                  } rounded-full bg-muted border border-border flex items-center justify-center font-bold text-muted-foreground shrink-0`}
                >
                  {(member.name || "?").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex flex-col justify-center min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                    {member.name}
                  </h3>
                  {member.badge && (
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary">
                      {member.badge}
                    </span>
                  )}
                </div>
                {member.role && (
                  <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase mt-1 mb-3">
                    {member.role}
                  </p>
                )}
                {member.bio && (
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4">
                    {member.bio}
                  </p>
                )}

                {(socialEntries.length > 0 || member.website) && (
                  <div className="flex flex-wrap gap-2 mt-auto">
                    {socialEntries.map(([key, url]) => {
                      const { Icon, label } = SOCIAL_ICON_MAP[key];
                      const isMail = url.startsWith("mailto:");
                      return (
                        <a
                          key={key}
                          href={url}
                          target={isMail ? undefined : "_blank"}
                          rel={isMail ? undefined : "noopener noreferrer"}
                          aria-label={`${member.name} ${label}`}
                          className="flex items-center justify-center w-9 h-9 rounded-full bg-muted text-foreground hover:bg-foreground hover:text-background transition-colors"
                        >
                          <Icon size={16} />
                        </a>
                      );
                    })}
                    {member.website && (
                      <a
                        href={member.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} Website`}
                        className="flex items-center justify-center w-9 h-9 rounded-full bg-muted text-foreground hover:bg-foreground hover:text-background transition-colors"
                      >
                        <Globe size={16} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
