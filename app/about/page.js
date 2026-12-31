import AboutUs from "@/components/about";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Crescent Moon",
  description:
    "Learn about Crescent Moon (Cmoon), a fast and minimalist platform for exploring movies and TV series.",
  path: "/about",
});

const AboutPage = () => {
  return (
    <div className="bg-background text-foreground min-h-screen pt-20">
      <AboutUs />
    </div>
  );
};

export default AboutPage;
