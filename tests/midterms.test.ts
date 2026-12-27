import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signUp } from "../lib/auth/accounts";
import { chatTurn } from "../lib/midterms/chat";
import { applyAction, createDashboard, listDashboards, MAX_DASHBOARDS, racesPrompt, renameDashboard, sanitizeLayout } from "../lib/midterms/dashboard";
import { addFavorite, listFavorites, removeFavorite } from "../lib/midterms/favorites";
import { balance, raceDetail, summarize, type RaceSummary } from "../lib/midterms/races";
import { fetchCatalog, resetCivicMemo } from "../lib/midterms/civic";
import { raceLabel } from "../lib/midterms/view";
import { testDb } from "./sqlite-db";

const NOW = Date.parse("2026-11-20T08:00:00Z"); // after the polls closed, while the count is still going
const BEFORE_POLLS = Date.parse("2026-10-20T00:00:00Z");
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));

const raw = (over: Record<string, unknown>) => ({
  id: 1,
  type: "US Senate",
  country: "US",
  province: "PA",
  district: null,
  municipality: null,
  election_name: "Pennsylvania US Senate",
  election_type: "Statewide",
  election_date: "2026-11-03T05:00:00.000Z",
  has_breakdown: true,
  has_map: true,
  percent_reporting: 40,
  candidates: [
    { name: "Ann Lee", party: "Republican", votes: 300, percent: 0, winner: false },
    { name: "Bo Diaz", party: "Democratic", votes: 700, percent: 0, winner: true },
  ],
  ...over,
});

describe("summarize", () => {
  it("classifies the four offices and skips primaries, runoffs, other dates, and the national composite", () => {
    expect(summarize(raw({}), [])?.office).toBe("senate");
    expect(summarize(raw({ type: "House of Representatives", election_name: "Pennsylvania US House 5", district: "PA-05" }), [])).toMatchObject({ office: "house", district: 5 });
    expect(summarize(raw({ type: "House of Representatives", election_name: "Wyoming US House At-Large", district: "WY-AL", province: "WY" }), [])).toMatchObject({ office: "house", district: 0 });
    expect(summarize(raw({ type: "Governor", election_name: "Pennsylvania Governor" }), [])?.office).toBe("governor");
    expect(summarize(raw({ type: "Referendum", election_name: "Missouri Amendment 8" }), [])?.office).toBe("measure");
    expect(summarize(raw({ type: "Referendum", election_type: "Local" }), [])).toBeNull();
    expect(summarize(raw({ election_name: "Pennsylvania US Senate Republican Primary" }), [])).toBeNull();
    expect(summarize(raw({ election_name: "Georgia US House 13 Runoff", type: "House of Representatives" }), [])).toBeNull();
    expect(summarize(raw({ election_date: "2026-06-02T05:00:00.000Z" }), [])).toBeNull();
    expect(summarize(raw({ province: "US", election_name: "United States Senate" }), [])).toBeNull();
    expect(summarize(raw({ type: "State House" }), [])).toBeNull();
  });

  it("orders candidates by votes, computes shares, and carries the source's call", () => {
    const race = summarize(raw({}), [])!;
    expect(race.candidates.map((c) => [c.name, c.pct, c.winner])).toEqual([["Bo Diaz", 70, true], ["Ann Lee", 30, false]]);
    expect(race.total).toBe(1000);
    expect(race.reporting).toBe(40);
  });

  it("ignores a winner flag before any votes are counted unless the candidate is unopposed", () => {
    const early = [
      { name: "Ann Lee", party: "Republican", votes: 0, percent: 0, winner: true },
      { name: "Bo Diaz", party: "Democratic", votes: 0, percent: 0, winner: false },
    ];
    expect(summarize(raw({ candidates: early }), [])!.candidates.some((c) => c.winner)).toBe(false);
    expect(summarize(raw({ candidates: [early[0]] }), [])!.candidates[0].winner).toBe(true);
  });

  it("lists major-party candidates, then independents, then write-ins before votes arrive", () => {
    const cands = ["Write-In", "Libertarian", "Independent", "Republican"].map((party, i) => ({ name: `C${i}  X`, party, votes: 0, percent: 0, winner: false }));
    expect(summarize(raw({ candidates: cands }), [])!.candidates.map((c) => c.party)).toEqual(["Republican", "Independent", "Libertarian", "Write-In"]);
    expect(summarize(raw({ candidates: cands }), [])!.candidates[0].name).toBe("C3 X");
  });

  it("attaches the race rating by office, state and district", () => {
    const ratings = [{ office: "house" as const, state: "PA", district: 7, rating: "tossup" as const }];
    expect(summarize(raw({ type: "House of Representatives", election_name: "Pennsylvania US House 7", district: "PA-07" }), ratings)?.rating).toBe("tossup");
    expect(summarize(raw({ type: "House of Representatives", election_name: "Pennsylvania US House 8", district: "PA-08" }), ratings)?.rating).toBeNull();
  });

  it("describes ballot measures from Ballotpedia, or from the name's own description", () => {
    const sheriffs = summarize(raw({ type: "Referendum", province: "MO", election_name: "Missouri Amendment 8" }), [])!;
    expect(sheriffs.about).toEqual({ text: "Require the election of county sheriffs", url: expect.stringContaining("ballotpedia.org/Missouri_Amendment_8") });
    const unknown = summarize(raw({ type: "Proposition", province: "ZZ", election_name: "Nowhere Proposition 9 - Rename the state bird" }), [])!;
    expect(unknown.about).toEqual({ text: "Rename the state bird", url: null });
    expect(raceLabel({ ...unknown, state: "AZ", title: "Arizona Proposition 142 - Prohibit DEI Preferences" })).toBe("Proposition 142");
    expect(summarize(raw({ type: "Referendum", election_name: "Nowhere Amendment 1" }), [])!.about).toBeUndefined();
    expect(summarize(raw({}), [])!.about).toBeUndefined();
  });
});

describe("raceDetail", () => {
  it("turns region results into counties with their 2024 margin", () => {
    const summary = summarize(raw({ id: 87000, type: "House of Representatives", election_name: "Pennsylvania US House 5", district: "PA-05" }), [])!;
    const detail = raceDetail(summary, fixture("civic-race-pa05.json"), { "42029": [300, 155, 460] });
    expect(detail.office).toBe("house");
    expect(detail.district).toBe(5);
    const chester = detail.counties.find((c) => c.name === "Chester")!;
    expect(chester.fips).toBe("42029");
    expect(chester.baseline2024).toBe(31.5);
    expect(chester.pres2024).toEqual({ harris: 300, trump: 155, total: 460 });
    expect(detail.counties.length).toBeGreaterThan(0);
    expect(detail.pollsClose).toMatch(/^2026-11-0/);
    expect(detail.candidates.map((c) => c.name)).toContain("Mary Gay Scanlon");
  });

  it("keeps town-level regions without a FIPS code", () => {
    const detail = raceDetail(summarize(raw({}), [])!, { ...raw({}), region_results: { abbot: { name: "Abbot", type: "Township", percent_reporting: 0, candidates: [] } } }, {});
    expect(detail.counties[0]).toMatchObject({ name: "Abbot", fips: null, baseline2024: null, pres2024: null });
  });

  it("matches Alaska's boroughs to the map by name, counting Chugach and Copper River as Valdez-Cordova", () => {
    const region = (name: string, votes: [number, number], reporting: number) => ({ name, type: "Borough", percent_reporting: reporting, candidates: [{ name: "Dee", party: "Democratic", votes: votes[0], percent: 0 }, { name: "Arr", party: "Republican", votes: votes[1], percent: 0 }] });
    // As civicAPI lists Alaska on Nov 3 2026: a statewide row and the 40 state house districts beside the boroughs,
    // the same votes broken down again.
    const districts = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`hd${i + 1}`, region(`House District ${i + 1}`, [1, 1], 50)]));
    const input = { ...raw({ province: "AK", election_name: "Alaska US Senate" }), region_results: { a: region("Alaska", [100, 75], 0), b: region("Anchorage Municipality", [60, 40], 50), c: region("Chugach Census Area", [10, 30], 100), d: region("Copper River Census Area", [25, 0], 50), e: region("Juneau City and Borough", [5, 5], 20), g: { ...region("Aleutians West Census Area", [3, 4], 2), fips: "02016" }, f: region("Federal Overseas Absentee", [1, 0], 0), ...districts } };
    // The baseline's 02020 is a state house district, not Anchorage.
    const detail = raceDetail(summarize(raw({ province: "AK", election_name: "Alaska US Senate" }), [])!, input, { "02020": [3924, 3041, 6965], "02016": [3000, 5000, 9273] });
    const byFips = new Map(detail.counties.map((c) => [c.fips, c]));
    expect(byFips.get("02020")).toMatchObject({ name: "Anchorage Municipality", baseline2024: null, pres2024: null });
    // Nor is 02016 Aleutians West, even where civicAPI gives the borough that code itself.
    expect(byFips.get("02016")).toMatchObject({ name: "Aleutians West Census Area", pres2024: null });
    expect(byFips.get("02110")?.total).toBe(10);
    expect(byFips.get("02261")).toMatchObject({ name: "Valdez-Cordova", total: 65, candidates: [{ name: "Dee", votes: 35, pct: 53.85 }, { name: "Arr", votes: 30, pct: 46.15 }] });
    expect(byFips.get("02261")?.reporting).toBeCloseTo((100 * 40 + 50 * 25) / 65);
    // The repeated breakdowns drop out, so no vote counts twice; overseas ballots stay, off the map.
    expect(detail.counties.some((c) => c.name === "Alaska" || /^House District/.test(c.name))).toBe(false);
    expect(detail.counties.find((c) => c.name === "Federal Overseas Absentee")?.fips).toBeNull();
  });
});

describe("balance", () => {
  const won = (office: RaceSummary["office"], party: string) => summarize(raw({ type: office === "house" ? "House of Representatives" : "US Senate", election_name: office === "house" ? "X US House 1" : "X US Senate", district: "PA-01", candidates: [{ name: "A", party, votes: 1, percent: 100, winner: true }] }), [])!;

  it("adds Senate seats not up this year and counts independents apart", () => {
    const b = balance([won("senate", "Democratic"), won("senate", "Republican"), won("senate", "Independent")]);
    expect(b.senate).toMatchObject({ D: 35, R: 32, other: 1, total: 100 });
    expect(b.house).toMatchObject({ D: 0, R: 0, total: 435, majority: 218 });
  });
});


describe("fetchCatalog", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetCivicMemo();
  });

  it("pages through each race type and keeps only Nov 3 general races", async () => {
    const gov = fixture("civic-search-governor.json");
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      calls.push(url);
      const races = url.includes("type=Governor") ? gov.races : [];
      return new Response(JSON.stringify({ count: races.length, offset: 0, limit: 500, races }));
    });
    const { races, stale } = await fetchCatalog(NOW);
    expect(stale).toBe(false);
    expect(races.length).toBeGreaterThan(5);
    expect(races.every((r) => r.office === "governor")).toBe(true);
    expect(calls.some((u) => u.includes("type=House%20of%20Representatives"))).toBe(true);
  });

  it("shows no votes or calls before the polls open, since civicAPI has shown test counts", async () => {
    const counted = { ...raw({ id: 7, type: "Governor", election_name: "Pennsylvania Governor" }) };
    vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify({ races: url.includes("type=Governor") ? [counted] : [] })));
    const { races } = await fetchCatalog(BEFORE_POLLS);
    expect(races[0]).toMatchObject({ reporting: 0, total: 0 });
    expect(races[0].candidates.every((c) => c.votes === 0 && !c.winner)).toBe(true);
  });

  it("asks each search in pages of 100, the House's five at once", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      calls.push(url);
      return new Response(JSON.stringify({ races: [] }));
    });
    await fetchCatalog(NOW);
    const house = calls.filter((u) => u.includes("type=House%20of%20Representatives"));
    expect(house.map((u) => new URL(u).searchParams.get("offset"))).toEqual(["0", "100", "200", "300", "400"]);
    expect(calls.every((u) => !u.includes("race/search") || u.includes("limit=100"))).toBe(true);
  });

  it("refreshes a failed search's races one by one, where the polls have closed", async () => {
    const gov = fixture("civic-search-governor.json");
    vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify({ races: url.includes("type=Governor") ? gov.races : [] })));
    await fetchCatalog(NOW);
    // civicAPI's Governor search is overloaded; its race endpoint still answers, without the search's id and type.
    const florida = gov.races.find((r: { id: number }) => r.id === 87069);
    const answer = Object.fromEntries(Object.entries(florida).filter(([k]) => k !== "id" && k !== "type")) as typeof florida;
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("race/search")) return new Response(url.includes("type=Governor") ? "overloaded" : JSON.stringify({ races: [] }), { status: url.includes("type=Governor") ? 503 : 200 });
      asked.push(url);
      if (url.endsWith("race/87069")) return new Response(JSON.stringify({ ...answer, percent_reporting: 61, candidates: answer.candidates.map((c: { votes?: number }, i: number) => ({ ...c, votes: 1000 - i })) }));
      return new Response("overloaded", { status: 503 });
    });
    const { races } = await fetchCatalog(NOW + 120_000);
    const fl = races.find((r) => r.id === 87069)!;
    expect(fl).toMatchObject({ reporting: 61, office: "governor", state: "FL" });
    expect(fl.missing).toBeUndefined();
    expect(fl.total).toBeGreaterThan(0);
    expect(races.find((r) => r.id === 87497)?.missing).toBe(true);
    expect(asked.length).toBeGreaterThan(1);
  });

  it("serves the last good catalog, marked stale, when civicAPI fails", async () => {
    const gov = fixture("civic-search-governor.json");
    vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify({ races: url.includes("type=Governor") ? gov.races : [] })));
    const first = await fetchCatalog(NOW);
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    const second = await fetchCatalog(NOW + 120_000);
    expect(second.stale).toBe(true);
    expect(second.races.length).toBe(first.races.length);
  });
});

describe("favorites", () => {
  it("adds, lists newest first, ignores duplicates, and removes", async () => {
    const db = testDb();
    const { user } = await signUp(db, "fan@example.com", "a long password", NOW);
    await addFavorite(db, user.id, 5, NOW);
    await addFavorite(db, user.id, 9, NOW + 1);
    await addFavorite(db, user.id, 5, NOW + 2);
    expect(await listFavorites(db, user.id)).toEqual([9, 5]);
    await removeFavorite(db, user.id, 9);
    expect(await listFavorites(db, user.id)).toEqual([5]);
  });
});

describe("AI dashboards", () => {
  const races = [summarize(raw({ id: 10 }), [])!, summarize(raw({ id: 11, type: "Governor", election_name: "Ohio Governor", province: "OH" }), [])!];
  const layout = (title: string, raceIds: number[]) => ({ title, sections: [{ title: "S", note: "", raceIds }] });

  it("lists every race compactly for the model, with the leader once votes are in", () => {
    const prompt = racesPrompt(races);
    expect(prompt).toContain("10|senate|PA|||Bo Diaz 70%|40|");
    expect(prompt).toContain("11|governor|OH");
  });

  it("drops race ids the catalog doesn't have, duplicates, and empty sections", () => {
    const clean = sanitizeLayout({ title: "Mine", sections: [{ title: "A", note: "", raceIds: [10, 999, 10] }, { title: "Empty", note: "", raceIds: [404] }] }, races);
    expect(clean.sections).toEqual([{ title: "A", note: "", raceIds: [10] }]);
  });

  it("creates, updates, renames and deletes through chat actions, only on the voter's own dashboards", async () => {
    const db = testDb();
    const { user } = await signUp(db, "ai@example.com", "a long password", NOW);
    const { user: other } = await signUp(db, "other@example.com", "a long password", NOW);
    const id = await applyAction(db, user.id, { type: "create", layout: layout("Close", [10, 999]) }, races, null, NOW);
    expect(await listDashboards(db, user.id)).toMatchObject([{ id, layout: layout("Close", [10]) }]);

    expect(await applyAction(db, user.id, { type: "update", dashboardId: id!, layout: layout("Close", [10, 11]) }, races, id, NOW + 1)).toBe(id);
    expect((await listDashboards(db, user.id))[0].layout).toMatchObject({ sections: [{ raceIds: [10, 11] }] });

    // Another voter can't touch it, even by naming its id.
    await applyAction(db, other.id, { type: "delete", dashboardId: id! }, races, null, NOW + 2);
    await applyAction(db, other.id, { type: "update", dashboardId: id!, layout: layout("Hijack", []) }, races, null, NOW + 2);
    expect((await listDashboards(db, user.id))[0].layout.title).toBe("Close");

    expect(await renameDashboard(db, user.id, id!, "Nail-biters", NOW + 3)).toBe(true);
    expect((await listDashboards(db, user.id))[0].layout.title).toBe("Nail-biters");

    expect(await applyAction(db, user.id, { type: "delete", dashboardId: id! }, races, id, NOW + 4)).toBeNull();
    expect(await listDashboards(db, user.id)).toEqual([]);
  });

  it("sends Grok the races, dashboards and conversation, runs its dashboard tool call, and returns its answer", async () => {
    const db = testDb();
    const { user } = await signUp(db, "chat@example.com", "a long password", NOW);
    const id = await createDashboard(db, user.id, layout("Close", [10]), NOW);
    const bodies: string[] = [];
    const sse = (output: unknown[]) =>
      new Response(`data: ${JSON.stringify({ type: "response.completed", response: { output } })}\n\n`, { headers: { "content-type": "text/event-stream" } });
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (String(url).includes("models.json")) return new Response("{}", { status: 404 });
      bodies.push(String(init?.body));
      if (bodies.length === 1) {
        const args = JSON.stringify({ dashboardId: id, layout: layout("Close", [10, 11]) });
        return sse([{ type: "function_call", call_id: "c1", name: "update_dashboard", arguments: args }]);
      }
      return sse([{ type: "message", content: [{ text: "Added Ohio." }] }]);
    });
    const progress: unknown[] = [];
    const dashboards = await listDashboards(db, user.id);
    const ctx = { db, userId: user.id, now: NOW, races, dashboards, openId: id, background: () => {}, starred: [11] };
    const turn = await chatTurn({ accessToken: "t", refreshToken: "r", expiresAt: NOW * 2 } as never, ctx, [{ role: "user", content: "add Ohio governor" }], (p) => progress.push(p));
    vi.unstubAllGlobals();

    expect(turn).toEqual({ reply: "Added Ohio.", changed: true, focusId: id });
    expect((await listDashboards(db, user.id))[0].layout).toMatchObject({ sections: [{ raceIds: [10, 11] }] });
    expect(progress).toContainEqual({ type: "lookup", label: "Updating “Close”" });
    expect(bodies[0]).toContain("11|governor|OH");
    expect(bodies[0]).toContain(`Open dashboard: ${id}`);
    expect(bodies[0]).toContain("Starred races: 11");
    expect(bodies[0]).toContain("add Ohio governor");
    expect(JSON.parse(bodies[0]).tools.map((t: { name?: string; type: string }) => t.name ?? t.type)).toContain("web_search");
    // The second request replays the call and carries its result.
    const second = JSON.parse(bodies[1]).input;
    expect(second).toContainEqual(expect.objectContaining({ type: "function_call", call_id: "c1", name: "update_dashboard" }));
    expect(second).toContainEqual({ type: "function_call_output", call_id: "c1", output: JSON.stringify({ ok: true, dashboardId: id }) });
  });

  it("refuses a chat update to a dashboard renamed while Grok was working", async () => {
    const db = testDb();
    const { user } = await signUp(db, "race@example.com", "a long password", NOW);
    const id = await createDashboard(db, user.id, layout("Close", [10]), NOW);
    const seen = await listDashboards(db, user.id);
    await renameDashboard(db, user.id, id, "Renamed", NOW + 1);
    await expect(applyAction(db, user.id, { type: "update", dashboardId: id, layout: layout("Close", [10, 11]) }, races, id, NOW + 2, seen)).rejects.toThrow(/changed while Grok/);
    expect((await listDashboards(db, user.id))[0].layout.title).toBe("Renamed");
  });

  it("refuses to create more than the limit", async () => {
    const db = testDb();
    const { user } = await signUp(db, "many@example.com", "a long password", NOW);
    for (let i = 0; i < MAX_DASHBOARDS; i++) await createDashboard(db, user.id, layout(`D${i}`, [10]), NOW + i);
    await expect(applyAction(db, user.id, { type: "create", layout: layout("One more", [10]) }, races, null, NOW)).rejects.toThrow(/up to/);
  });
});
