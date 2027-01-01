import "./globals.css";
import { Inter, Space_Grotesk } from "next/font/google";
import Script from "next/script"; // <--- Make sure this line is here!

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});
import nextDynamic from "next/dynamic";
import ThemeWrapper from "@/components/themewrappr";
import PublicChrome from "@/components/PublicChrome";
import PostHogProvider from "@/components/PostHogProvider";
import { getSiteConfig } from "@/lib/site-config";

export const revalidate = 3600;
// import SplashScreen from "@/components/ui/SplashScreen";
// import LiteModeBanner from "@/components/litemodebanner";

const PopupDeveloperFeedback = nextDynamic(() =>
  import("@/components/feedback").then((mod) => mod.PopupDeveloperFeedback),
);

const BASE_URL = "https://cmoon.sumit.info.np";

export async function generateMetadata() {
  const siteConfig = await getSiteConfig();
  const siteName = siteConfig?.general?.shortName || "Cmoon";
  const fullTitle = `${siteName} - Watch Movies & TV Shows Online`;
  const description =
    siteConfig?.general?.siteDescription ||
    "Stream movies and TV shows online in HD quality on Cmoon. Fast, responsive and entertainment-focused streaming platform.";
  const titleTemplate = siteConfig?.general?.seoTitleTemplate || `%s | ${siteName}`;
  const ogImage = siteConfig?.seo?.ogImageUrl || `${BASE_URL}/og-banner.jpg`;
  const faviconUrl = siteConfig?.visual?.faviconUrl || "/favicon.ico";
  const robotsIndex = siteConfig?.seo?.robotsIndex !== false;
  const robotsFollow = siteConfig?.seo?.robotsFollow !== false;
  const keywordsList = siteConfig?.seo?.keywords
    ? String(siteConfig.seo.keywords)
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : [
        "Cmoon",
        "Crescent Moon",
        "watch movies online",
        "stream tv shows",
        "HD streaming",
        "movies online",
        "tv series",
      ];

  return {
    metadataBase: new URL(BASE_URL),

    title: {
      default: fullTitle,
      template: titleTemplate,
    },

    description,

  keywords: keywordsList,

  authors: [{ name: "Sumit Pokhrel" }],
  creator: "Sumit Pokhrel",
  publisher: siteName,

  applicationName: siteName,

  alternates: {
    canonical: BASE_URL,
  },

  robots: {
    index: robotsIndex,
    follow: robotsFollow,
    nocache: false,
    googleBot: {
      index: robotsIndex,
      follow: robotsFollow,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  category: "entertainment",

  icons: {
    icon: [
      { url: faviconUrl },
      { url: "/icon0.svg", type: "image/svg+xml" },
    ],
    shortcut: [faviconUrl],
    apple: [{ url: "/apple-icon.png" }],
  },

  manifest: "/manifest.json",

  openGraph: {
    title: fullTitle,
    description,
    url: BASE_URL,
    siteName,
    locale: "en_US",
    type: "website",

    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: siteName,
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: fullTitle,
    description,
    images: [ogImage],
  },

  appleWebApp: {
    capable: true,
    title: "Cmoon",
    statusBarStyle: "black-translucent",
  },

  verification: {
    other: {
      "msvalidate.01": "C94A436E9262EFD0C59B769DBCBF17F7",
    },
  },
  };
}

export default async function RootLayout({ children }) {
  const siteConfig = await getSiteConfig();
  const enableFeedback = siteConfig?.general?.featureFlags?.enableFeedback !== false;

  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <head>
        {/* Theme Color */}

        <meta name="theme-color" content="#000000" />

        <meta
          name="google-adsense-account"
          content="ca-pub-1069983810172301"
        ></meta>

        {/* Apple */}
        <meta name="apple-mobile-web-app-title" content="Cmoon" />
        <meta name="apple-mobile-web-app-capable" content="yes" />

        {/* Mobile Optimization */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover"
        />

        {/* Preconnects */}
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="dns-prefetch" href="https://image.tmdb.org" />

        {/* Umami */}

        {/* Structured Data */}
        {/* <!-- Cloudflare Web Analytics --> */}
        <Script
          strategy="lazyOnload"
          src="https://cloud.umami.is/script.js"
          data-website-id="ef34f090-3fa5-4f40-a41e-eb05a3710d1b"
        ></Script>
        <Script id="clarity-script" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "x8f0e4qaxu");
          `}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-9B1XNB1F0D"
          strategy="lazyOnload"
        />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-9B1XNB1F0D');
          `}
        </Script>
        <Script
          strategy="lazyOnload"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "de022bcad822493286b101c58245c2b9"}'
        ></Script>
        {/* <!-- End Cloudflare Web Analytics --> */}
        <Script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Cmoon",
              alternateName: "Crescent Moon",
              url: BASE_URL,
              potentialAction: {
                "@type": "SearchAction",
                target: `${BASE_URL}/search/{search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
      </head>

      <body className="bg-background text-foreground antialiased">
        <PostHogProvider>
          <ThemeWrapper defaultSiteConfig={siteConfig}>
            <PublicChrome
              siteConfig={siteConfig}
              feedbackSlot={enableFeedback ? <PopupDeveloperFeedback /> : null}
            >
              {children}
            </PublicChrome>
          </ThemeWrapper>
        </PostHogProvider>
      </body>
    </html>
  );
}
