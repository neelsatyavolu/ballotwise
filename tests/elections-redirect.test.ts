import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it, vi } from "vitest";

vi.mock("@opennextjs/cloudflare", () => ({ initOpenNextCloudflareForDev: () => {} }));

describe("old /midterms links", async () => {
  const { default: config } = await import("../next.config");
  const rules = await config.redirects!();
  const redirected = (path: string) => rules.some((r) => getPathMatch(r.source, { strict: true })(path));

  it.each(["/midterms", "/midterms/123", "/midterms/past", "/midterms/forecast/senate", "/midterms/dashboards/view"])("%s goes to /elections", (path) => {
    expect(redirected(path)).toBe(true);
  });

  // The iOS app and the past-results map load these from their old addresses.
  it.each(["/midterms/photos/Bob.webp", "/midterms/maps/US.json", "/midterms/past/2026-senate.json", "/midterms/past-tiles/2026-senate.pmtiles", "/api/midterms"])("%s stays put", (path) => {
    expect(redirected(path)).toBe(false);
  });
});
