import SpotlightCarousel from "@/components/display/carausel";
import TopTen from "@/components/display/TopTen";
import HomeDisplay from "@/components/display/HomeDisplay";
import AdblockerModal from "@/components/adblockmodel";
import { getTrendingAll } from "@/lib/tmdb";
import { getSiteConfig } from "@/lib/site-config";

export default async function Home() {
  const [siteConfig, trending] = await Promise.all([
    getSiteConfig(),
    getTrendingAll("day", 1),
  ]);

  const hiddenIds = new Set(
    (siteConfig?.homepage?.hiddenTmdbIds || []).map((id) => String(id)),
  );
  const filteredTrending = (trending || []).filter(
    (item) => !hiddenIds.has(String(item.id)),
  );

  const sections = siteConfig?.homepage?.sections || [];
  const isSectionVisible = (type, fallback = true) => {
    const found = sections.find((s) => s.type === type);
    return found ? found.visible !== false : fallback;
  };

  const showSpotlight = isSectionVisible("spotlight", true);
  const showTopTen = isSectionVisible("topten", true);
  const showTrending = isSectionVisible("trending_grid", true);
  const enableAdNotice = siteConfig?.general?.featureFlags?.enableAdNotice !== false;

  return (
    <div className=" m-0 bg-background text-foreground h-auto">
      {showSpotlight && <SpotlightCarousel />}
      {showTopTen && <TopTen />}
      {showTrending && (
        <div className="w-full flex px-0 sm:px-4  justify-center items-center">
          <HomeDisplay initialData={filteredTrending} />
        </div>
      )}
      {enableAdNotice && <AdblockerModal />}
    </div>
  );
}
