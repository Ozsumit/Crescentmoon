import { StaticDeveloperFeedback } from "@/components/feedback";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Feedback",
  description:
    "Report bugs, suggest features, or share feedback to help improve Crescent Moon.",
  path: "/feedback",
});

export default function FeedbackPage() {
  return (
    <main className="min-h-screen p-4 pt-24 sm:p-8 max-w-4xl mx-auto">
      <StaticDeveloperFeedback />
    </main>
  );
}
