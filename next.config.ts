import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

/**
 * The tracker's pages were at /midterms until December 2026. Its API (/api/midterms) and static files (photos, maps,
 * past results) keep their old addresses, since the iOS app reads them there.
 */
const MIDTERMS_PAGE = "/midterms/:path((?!photos/|local-photos/|maps/|vendor/|past/|past-tiles/).*)";

const nextConfig: NextConfig = {
  redirects: async () => [
    { source: "/midterms", destination: "/elections", permanent: true },
    { source: MIDTERMS_PAGE, destination: "/elections/:path", permanent: true },
  ],
  // CI deploys skip the build's own type check; the workflow's checks job runs tsc instead.
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === "1" },
};

export default nextConfig;

// Gives `next dev` the D1 binding from wrangler.jsonc (a local SQLite copy).
initOpenNextCloudflareForDev();
