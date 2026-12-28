import {
  getFeedback,
  getVideoSources,
  getAdminOverview,
  getActivityLogs,
} from "./action";
import { fetchSiteConfigDirectlyFromNeon } from "@/lib/site-config";
import AdminShell from "./AdminShell";

export const dynamic = "force-dynamic";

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
