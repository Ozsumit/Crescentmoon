export const CARD_STYLE_OPTIONS = [
  {
    id: "overlay",
    label: "Classic Overlay",
    desc: "Full-bleed poster with title over gradient",
  },
  {
    id: "editorial",
    label: "Editorial Caption",
    desc: "Unobstructed artwork with caption below",
  },
  {
    id: "minimal",
    label: "Minimal Framed",
    desc: "Hairline poster frame with quiet single-line title",
  },
  {
    id: "glass",
    label: "Glass Panel",
    desc: "Frosted floating caption bar on artwork",
  },
];

export const GRID_DENSITY_OPTIONS = [
  { id: "compact", label: "Compact" },
  { id: "comfortable", label: "Comfortable" },
  { id: "spacious", label: "Spacious" },
];

export const DESIGN_PRESET_SETS = [
  {
    id: "classic-cinema",
    label: "Classic Cinema",
    desc: "Spotlight + Overlay + Default corners",
    layout: "default",
    cardStyle: "overlay",
    gridDensity: "comfortable",
    borderRadiusPreset: "default",
  },
  {
    id: "editorial-showcase",
    label: "Editorial Showcase",
    desc: "Editorial + Caption cards + Compact corners",
    layout: "editorial",
    cardStyle: "editorial",
    gridDensity: "spacious",
    borderRadiusPreset: "compact",
  },
  {
    id: "minimal-studio",
    label: "Minimal Studio",
    desc: "Editorial + Minimal framed + Sharp corners",
    layout: "editorial",
    cardStyle: "minimal",
    gridDensity: "compact",
    borderRadiusPreset: "sharp",
  },
  {
    id: "frosted-glass",
    label: "Frosted Glass",
    desc: "Spotlight + Glass panel + Soft corners",
    layout: "default",
    cardStyle: "glass",
    gridDensity: "comfortable",
    borderRadiusPreset: "soft",
  },
];
