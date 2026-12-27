import { getFeedback, getVideoSources, getAdminOverview } from "./action";
import { getSiteConfig } from "@/lib/site-config";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [initialConfig, initialSources, initialFeedback, initialOverview] =
    await Promise.all([
      getSiteConfig(),
      getVideoSources(),
      getFeedback(),
      getAdminOverview(),
    ]);

  return (
    <AdminDashboard
      initialConfig={initialConfig}
      initialSources={initialSources}
      initialFeedback={initialFeedback}
      initialOverview={initialOverview}
    />
  );
}
