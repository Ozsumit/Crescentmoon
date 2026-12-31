import { PageContainer } from "@/components/themewrappr";
import TeamShowcase from "@/components/TeamShowcase";
import { getSiteConfig } from "@/lib/site-config";

export const revalidate = 300;

export async function generateMetadata() {
  const siteConfig = await getSiteConfig();
  return {
    title: siteConfig?.team?.title
      ? `Team — ${siteConfig.general?.shortName || "Cmoon"}`
      : "The Team",
    description:
      siteConfig?.team?.subtitle ||
      "Meet the people behind Crescent Moon.",
  };
}

export default async function TheTeamPage() {
  const siteConfig = await getSiteConfig();
  return (
    <PageContainer>
      <TeamShowcase team={siteConfig?.team} />
    </PageContainer>
  );
}
