import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Keep incrementalCache disabled so Next.js/TMDB fetches do not consume
// Workers KV daily put limits (1,000/day on free tier).
// Public config & video sources are cached via a single KV snapshot key
// (written only on admin Save) + isolate memory + client localStorage.
export default defineCloudflareConfig({});
