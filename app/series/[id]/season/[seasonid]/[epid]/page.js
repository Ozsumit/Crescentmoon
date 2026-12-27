import EpisodeInfo from "@/components/info/EpisodeInfo";
import { getVideoSources } from "@/lib/video-sources";
import { getEpisodeBundle } from "@/lib/tmdb";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cmoon.sumit.info.np";

export const fetchEpisodeData = getEpisodeBundle;

/**
 * ✅ Dynamic SEO Metadata
 */
export async function generateMetadata({ params }) {
  // Await the params Promise
  const resolvedParams = await params;
  const { id, seasonid, epid } = resolvedParams;

  try {
    const { seriesData, episodeData } = await fetchEpisodeData(
      id,
      seasonid,
      epid,
    );

    const title = `${episodeData.name} - ${seriesData.name} | Cmoon`;

    const description =
      episodeData.overview?.slice(0, 155) ||
      `Watch ${episodeData.name} from ${seriesData.name} online in HD quality on Cmoon.`;

    const image = episodeData.still_path
      ? `https://image.tmdb.org/t/p/w780${episodeData.still_path}`
      : `${BASE_URL}/og-banner.jpg`;

    return {
      title,
      description,

      keywords: [
        episodeData.name,
        seriesData.name,
        `Season ${seasonid}`,
        `Episode ${epid}`,
        "watch episodes online",
        "HD streaming",
        "Cmoon",
      ],

      alternates: {
        canonical: `${BASE_URL}/series/${id}/season/${seasonid}/${epid}`,
      },

      openGraph: {
        title,
        description,
        url: `${BASE_URL}/series/${id}/season/${seasonid}/${epid}`,
        siteName: "Cmoon",
        type: "video.episode",

        images: [
          {
            url: image,
            width: 1280,
            height: 720,
            alt: episodeData.name,
          },
        ],
      },

      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
      },

      robots: {
        index: true,
        follow: true,
      },
    };
  } catch (error) {
    return {
      title: "Episode Details | Cmoon",
      description: "Watch TV episodes online on Cmoon.",
    };
  }
}

/**
 * ✅ JSON-LD Structured Data
 */
function generateEpisodeSchema(episodeData, seriesData, id, seasonid, epid) {
  return {
    "@context": "https://schema.org",

    "@type": "TVEpisode",

    name: episodeData.name,

    description: episodeData.overview,

    episodeNumber: Number(epid),

    partOfSeason: {
      "@type": "TVSeason",
      seasonNumber: Number(seasonid),
    },

    partOfSeries: {
      "@type": "TVSeries",
      name: seriesData.name,
    },

    image: episodeData.still_path
      ? `https://image.tmdb.org/t/p/w780${episodeData.still_path}`
      : undefined,

    datePublished: episodeData.air_date,

    url: `${BASE_URL}/series/${id}/season/${seasonid}/episode/${epid}`,
  };
}

/**
 * ✅ Episode Details Page
 */
export default async function EpisodeDetailsPage({ params }) {
  // Await the params Promise
  const resolvedParams = await params;
  const { id, seasonid, epid } = resolvedParams;

  try {
    const [data, videoSources] = await Promise.all([
      fetchEpisodeData(id, seasonid, epid),
      getVideoSources("tv"),
    ]);

    const jsonLd = generateEpisodeSchema(
      data.episodeData,
      data.seriesData,
      id,
      seasonid,
      epid,
    );

    return (
      <>
        {/* ✅ Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd),
          }}
        />

        <div className="p-4">
          <EpisodeInfo
            episodeDetails={data.episodeData}
            seriesId={id}
            seasonData={data.seasonData}
            seriesData={data.seriesData}
            videoSources={videoSources}
            cast={data.episodeData.credits?.cast || []}
            recommendations={data.recommendations?.slice(0, 10) || []}
          />
        </div>
      </>
    );
  } catch (error) {
    return (
      <div className="min-h-screen bg-neutral-950 p-4 text-red-500">
        <h1 className="text-xl font-semibold">Error Loading Episode Details</h1>

        <p>{error.message}</p>
      </div>
    );
  }
}
