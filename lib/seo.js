export const SITE_BASE_URL = "https://cmoon.sumit.info.np";
export const DEFAULT_OG_IMAGE = `${SITE_BASE_URL}/og-banner.jpg`;

export function buildPageMetadata({
  title,
  description,
  path = "/",
  image = DEFAULT_OG_IMAGE,
  type = "website",
  siteName = "Cmoon",
  noIndex = false,
} = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl =
    normalizedPath === "/" ? SITE_BASE_URL : `${SITE_BASE_URL}${normalizedPath}`;
  const absoluteImage = /^https?:\/\//i.test(image)
    ? image
    : `${SITE_BASE_URL}${image.startsWith("/") ? image : `/${image}`}`;

  const metadata = {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName,
      locale: "en_US",
      type,
      images: [
        {
          url: absoluteImage,
          width: 1200,
          height: 630,
          alt: title || siteName,
          type: absoluteImage.endsWith(".png") ? "image/png" : "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };

  if (noIndex) {
    metadata.robots = {
      index: false,
      follow: false,
    };
  }

  return metadata;
}
