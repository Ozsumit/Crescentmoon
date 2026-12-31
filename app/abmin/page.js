import {
  getFeedback,
  getVideoSources,
  getAdminOverview,
  getActivityLogs,
} from "./action";
import { fetchSiteConfigDirectlyFromNeon } from "@/lib/site-config";
import AdminShell from "./AdminShell";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Admin Workspace",
  description: "Crescent Moon content management and administration.",
  path: "/abmin",
  noIndex: true,
});

export default async function AdminPage() {
  const [
    initialConfig,
    initialSources,
    initialFeedback,
    initialOverview,
    initialLogs,
  ] = await Promise.all([
    fetchSiteConfigDirectlyFromNeon(),
    getVideoSources(),
    getFeedback(100),
    getAdminOverview(),
    getActivityLogs("all", 50),
  ]);

  return (
    <AdminShell
      initialConfig={initialConfig}
      initialSources={initialSources}
      initialFeedback={initialFeedback}
      initialOverview={initialOverview}
      initialLogs={initialLogs}
    />
  );
}
