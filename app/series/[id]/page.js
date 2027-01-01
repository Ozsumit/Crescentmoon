import { notFound } from "next/navigation";
import TvInfo from "@/components/info/TvInfo";
import { getTvDetails } from "@/lib/tmdb";

export const revalidate = 3600;

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cmoon.sumit.info.np";

/**
 * ✅ Dynamic SEO Metadata
 */
export async function generateMetadata({ params }) {
  // Await params for Next.js 15 compatibility
  const resolvedParams = await params;
  const { id } = resolvedParams;

  try {
    const { data, genreArr } = await getTvDetails(id);

    const title = `${data.name} (${data.first_air_date?.slice(
      0,
      4,
    )}) - Watch Online | Cmoon`;

    const description =
      data.overview?.slice(0, 155) ||
      `Watch ${data.name} online in HD quality on Cmoon.`;

    // Prefer 16:9 backdrop for social share cards (WhatsApp, X, Facebook, Discord)
    const ogImage = data.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`
      : data.poster_path
        ? `https://image.tmdb.org/t/p/w780${data.poster_path}`
        : `${BASE_URL}/og-banner.jpg`;

    const keywords = [
      data.name,
      ...genreArr,
      "watch tv shows online",
      "stream series",
      "HD series",
      "Cmoon",
    ];

    return {
      title,
      description,
      keywords,

      alternates: {
        canonical: `${BASE_URL}/series/${id}`,
      },

      openGraph: {
        title,
        description,
        url: `${BASE_URL}/series/${id}`,
        siteName: "Cmoon",
        images: [
          {
            url: ogImage,
            width: 1280,
            height: 720,
            alt: data.name,
          },
        ],
        locale: "en_US",
        type: "video.tv_show",
      },

      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },

      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },

      metadataBase: new URL(BASE_URL),

      category: "entertainment",
    };
  } catch (error) {
    console.error("Error generating TV metadata:", error);
    return {
      title: "Series Not Found | Cmoon",
      description: "The requested TV series could not be found.",
    };
  }
}

/**
 * ✅ JSON-LD Structured Data
 */
function generateTvSchema(data, id) {
  return {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: data.name,
    image: `https://image.tmdb.org/t/p/w780${data.poster_path}`,
    description: data.overview,
    datePublished: data.first_air_date,

    aggregateRating: data.vote_average
      ? {
          "@type": "AggregateRating",
          ratingValue: data.vote_average,
          ratingCount: data.vote_count,
        }
      : undefined,

    numberOfEpisodes: data.number_of_episodes,
    numberOfSeasons: data.number_of_seasons,

    url: `${BASE_URL}/series/${id}`,
  };
}

const TvDetail = async ({ params }) => {
  // Await params for Next.js 15 compatibility
  const resolvedParams = await params;
  const { id } = resolvedParams;

  let result;
  try {
    result = await getTvDetails(id);
  } catch (error) {
    if (error?.status === 404) {
      notFound();
    }
    throw error;
  }

  const { data, genreArr } = result;
  if (!data) {
    notFound();
  }

  const jsonLd = generateTvSchema(data, id);
  const {
    credits,
    videos,
    recommendations,
    reviews,
    ...slimTvDetail
  } = data;

  return (
    <>
      {/* ✅ Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />

      <TvInfo
        TvDetail={slimTvDetail}
        genreArr={genreArr}
        id={id}
        castInfo={credits?.cast?.slice(0, 10) || []}
        recommendations={recommendations?.results?.slice(0, 6) || []}
        reviews={reviews?.results?.slice(0, 5) || []}
      />
    </>
  );
};

export default TvDetail;