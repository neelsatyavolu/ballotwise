import { describe, expect, it } from "vitest";
import { electionToday, LOOK_AHEAD_MS, shouldLookAhead, splitElections } from "../lib/ballot/schedule";

const g = (id: string, electionDate: string | null) => ({ id, electionDate });

describe("electionToday", () => {
  it("keeps election day going until it ends in Hawaii", () => {
    // 2026-11-04 08:00 UTC is still Nov 3 in Honolulu (UTC-10).
    expect(electionToday(Date.UTC(2026, 10, 4, 8))).toBe("2026-11-03");
    expect(electionToday(Date.UTC(2026, 10, 4, 11))).toBe("2026-11-04");
  });
});

describe("splitElections", () => {
  it("moves elections before today into past, newest first, and keeps undated ones upcoming", () => {
    const guides = [g("a", "2026-06-02"), g("b", "2026-11-03"), g("c", "2027-03-02"), g("d", null)];
    const { upcoming, past } = splitElections(guides, "2026-11-27");
    expect(upcoming.map((x) => x.id)).toEqual(["c", "d"]);
    expect(past.map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("treats election day itself as upcoming", () => {
    expect(splitElections([g("a", "2026-11-03")], "2026-11-03").upcoming).toHaveLength(1);
  });
});

describe("shouldLookAhead", () => {
  const now = Date.UTC(2026, 10, 27, 20);
  const base = { status: "ready" as const, upcomingCount: 0, latestPast: "2026-11-03", lastSearchedAt: Date.UTC(2026, 9, 1), now };

  it("searches once every election has passed since the last search", () => {
    expect(shouldLookAhead(base)).toBe(true);
  });

  it("never searches while races are still upcoming or a search is running or failed", () => {
    expect(shouldLookAhead({ ...base, upcomingCount: 1 })).toBe(false);
    expect(shouldLookAhead({ ...base, status: "finding" })).toBe(false);
    expect(shouldLookAhead({ ...base, status: "failed" })).toBe(false);
  });

  it("waits a week between searches that found nothing new", () => {
    const searched = Date.UTC(2026, 10, 25);
    expect(shouldLookAhead({ ...base, lastSearchedAt: searched })).toBe(false);
    expect(shouldLookAhead({ ...base, lastSearchedAt: searched, now: searched + LOOK_AHEAD_MS + 1 })).toBe(true);
  });

  it("rechecks weekly for a ballot that has never had races", () => {
    expect(shouldLookAhead({ ...base, latestPast: null, lastSearchedAt: now - 1000 })).toBe(false);
    expect(shouldLookAhead({ ...base, latestPast: null, lastSearchedAt: now - LOOK_AHEAD_MS - 1 })).toBe(true);
  });
});
