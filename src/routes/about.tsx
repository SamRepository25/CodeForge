import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/components/AboutPage";

const URL_ABOUT = "https://codeforgedev.vercel.app/about";
const OG_IMAGE = "https://codeforgedev.vercel.app/og-image.png";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — CodeForge" },
      { name: "description", content: "Computer science student exploring cloud infrastructure, networking and cybersecurity through practical projects and technical writing." },
      { property: "og:title", content: "About — CodeForge" },
      { property: "og:description", content: "About the computer science student behind CodeForge, with interests in cloud infrastructure, networking and cybersecurity." },
      { property: "og:url", content: URL_ABOUT },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: URL_ABOUT }],
  }),
  component: AboutPage,
});
