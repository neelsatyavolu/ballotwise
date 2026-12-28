// The past elections on the precinct map (scripts/build-precincts.mjs builds their tiles and summaries; 2026's
// come from scripts/build-past-2026.mjs).

export type Office = "president" | "senate" | "governor";

export const OFFICES: { id: Office; label: string }[] = [
  { id: "president", label: "President" },
  { id: "senate", label: "Senate" },
  { id: "governor", label: "Governor" },
];

/**
 * Newest first within each office; the first is the one the map opens on. `swingFrom` is the race the Swing view
 * compares against, for the presidential races (scripts/build-past-shift.mjs builds their files). `precinctsIn` lists the
 * states with precincts in an election that has them for only some; the rest of the map is counties.
 */
export const ELECTIONS: { id: string; office: Office; year: number; swingFrom?: number; label?: string; precinctsIn?: string[] }[] = [
  { id: "2024-president", office: "president", year: 2024, swingFrom: 2020 },
  { id: "2020-president", office: "president", year: 2020, swingFrom: 2016 },
  { id: "2016-president", office: "president", year: 2016, swingFrom: 2012 },
  { id: "2026-senate", office: "senate", year: 2026, precinctsIn: ["DE", "FL", "GA", "LA", "MS", "MT", "NC", "NE", "NM", "SC", "WY"] },
  { id: "2018-senate", office: "senate", year: 2018 },
  // Minnesota's special election and Mississippi's special runoff, for each state's other seat.
  { id: "2018-senate-special", office: "senate", year: 2018, label: "2018 special" },
  { id: "2026-governor", office: "governor", year: 2026, precinctsIn: ["FL", "GA", "MD", "NE", "NM", "SC", "VT", "WY"] },
  { id: "2018-governor", office: "governor", year: 2018 },
];

/** Tiles live in R2 behind custom-worker.ts; NEXT_PUBLIC_PAST_TILES points `next dev` at a local copy instead. */
const TILES = process.env.NEXT_PUBLIC_PAST_TILES ?? "/midterms/past-tiles";
export const tilesUrl = (id: string) => `pmtiles://${new URL(`${TILES}/${id}.pmtiles`, location.href).href}`;
export const summaryUrl = (id: string) => `/midterms/past/${id}.json`;
export const swingUrl = (id: string) => `/midterms/past/swing-${id}.json`;
