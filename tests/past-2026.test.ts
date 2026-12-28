import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ELECTIONS } from "../components/midterms/past/elections";
import type { Summary } from "../lib/midterms/pastResults";

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const summary = (id: string): Summary => read(`../public/midterms/past/${id}.json`);
const certified: { races: { st: string; office: string; cands: [string, string, number][] }[] } = read("../scripts/data/past-2026-certified.json");

describe("past-results elections", () => {
  it("each have a summary for the sidebar", () => {
    for (const e of ELECTIONS) expect(summary(e.id)).toMatchObject({ id: e.id, year: e.year });
  });

  it("list precinct states only where the election was held", () => {
    for (const e of ELECTIONS) for (const st of e.precinctsIn ?? []) expect(summary(e.id).states[st], `${e.id} ${st}`).toBeDefined();
  });
});

describe("2026 summaries", () => {
  it("cover every state that voted", () => {
    expect(Object.keys(summary("2026-senate").states)).toHaveLength(35);
    expect(Object.keys(summary("2026-governor").states)).toHaveLength(36);
  });

  it("have candidates that add up to each state's total", () => {
    for (const id of ["2026-senate", "2026-governor"]) {
      for (const [st, s] of Object.entries(summary(id).states)) expect(s.cands.reduce((n, c) => n + c.votes, 0), `${id} ${st}`).toBe(s.total);
    }
  });

  it("use the certified count where civicAPI stopped short", () => {
    for (const race of certified.races) {
      const s = summary(`2026-${race.office.toLowerCase()}`).states[race.st];
      expect(s.total, `${race.st} ${race.office}`).toBe(race.cands.reduce((n, c) => n + c[2], 0));
    }
    expect(summary("2026-governor").states.NY.cands[0]).toEqual({ name: "Kathy Hochul", party: "DEM", votes: 3795641 });
  });

  it("tell an independent apart from the major parties", () => {
    expect(summary("2026-senate").states.NE.slots).toEqual({ d: undefined, r: { name: "Pete Ricketts", party: "GOP" }, a: { name: "Dan Osborn", party: "IND" } });
  });
});
