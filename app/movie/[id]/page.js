import { notFound } from "next/navigation";
import MovieInfo from "@/components/info/MovieInfo";
import { getMovieDetails } from "@/lib/tmdb";

export const revalidate = 1800;

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cmoon.sumit.info.np";

/**
 * ✅ Dynamic SEO Metadata
 */
export async function generateMetadata({ params }) {
  // Awaiting params for Next.js 15 compatibility
  const resolvedParams = await params;
  const { id } = resolvedParams;

  try {
    const { data, genreArr } = await getMovieDetails(id);

    const year = data.release_date?.slice(0, 4);
    const title = year
      ? `${data.title} (${year}) — Watch Online | Cmoon`
      : `${data.title} — Watch Online | Cmoon`;

    const description =
      data.overview?.slice(0, 155) ||
      `Watch ${data.title} online in HD quality on Cmoon.`;

    // Prefer 16:9 backdrop for social share cards (WhatsApp, X, Facebook, Discord)
    const ogImage = data.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`
      : data.poster_path
        ? `https://image.tmdb.org/t/p/w780${data.poster_path}`
        : `${BASE_URL}/og-banner.jpg`;

    const keywords = [
      data.title,
      ...genreArr,
      "watch movies online",
      "stream movies",
      "HD movies",
      "Cmoon",
    ];

    return {
      title,
      description,
      keywords,
      alternates: {
        canonical: `${BASE_URL}/movie/${id}`,
      },
      openGraph: {
        title,
        description,
        url: `${BASE_URL}/movie/${id}`,
        siteName: "Cmoon",
        images: [
          {
            url: ogImage,
            width: 1280,
            height: 720,
            alt: data.title,
          },
        ],
        locale: "en_US",
        type: "video.movie",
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
    console.error("Error generating metadata:", error);
    return {
      title: "Movie Not Found | Cmoon",
      description: "The requested movie could not be found.",
    };
  }
}

/**
 * ✅ JSON-LD Structured Data
 */
function generateMovieSchema(data, id) {
  return {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: data.title,
    image: `https://image.tmdb.org/t/p/w780${data.poster_path}`,
    description: data.overview,
    datePublished: data.release_date,
    aggregateRating: data.vote_average
      ? {
          "@type": "AggregateRating",
          ratingValue: data.vote_average,
          ratingCount: data.vote_count,
        }
      : undefined,
    url: `${BASE_URL}/movie/${id}`,
  };
}

const MovieDetail = async ({ params }) => {
  // Awaiting params for Next.js 15 compatibility
  const resolvedParams = await params;
  const { id } = resolvedParams;

  let movieResult;
  try {
    movieResult = await getMovieDetails(id);
  } catch (error) {
    if (error?.status === 404) {
      notFound();
    }
    throw error;
  }

  const { data, genreArr } = movieResult;
  if (!data) {
    notFound();
  }

  const jsonLd = generateMovieSchema(data, id);
  const {
    credits,
    videos,
    recommendations,
    reviews,
    ...slimMovieDetail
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

      <MovieInfo
        MovieDetail={slimMovieDetail}
        genreArr={genreArr}
        id={id}
        cast={credits?.cast?.slice(0, 10) || []}
        recommendations={recommendations?.results?.slice(0, 12) || []}
        reviews={reviews?.results?.slice(0, 5) || []}
      />
    </>
  );
};

export default MovieDetail;
