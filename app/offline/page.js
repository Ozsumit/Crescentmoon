import OfflineClient from "@/components/OfflineClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Offline",
  description: "You are currently offline. View your saved library and retry when reconnected.",
  path: "/offline",
  noIndex: true,
});

export default function OfflinePage() {
  return <OfflineClient />;
}
