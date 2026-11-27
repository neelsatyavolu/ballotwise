import type { BallotStatus } from "./store";

/** How long a ballot with nothing upcoming waits before looking for its next elections again. */
export const LOOK_AHEAD_MS = 7 * 86_400_000;

/**
 * Today's date as YYYY-MM-DD in Hawaii, the last US time zone to finish a day, so an election
 * counts as past only once its day has ended for every voter.
 */
export function electionToday(now: number = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Honolulu", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Splits contests into elections still to come (undated ones included) and past ones, newest past first. */
export function splitElections<T extends { electionDate: string | null }>(guides: readonly T[], today: string): { upcoming: T[]; past: T[] } {
  const isPast = (g: T) => g.electionDate !== null && g.electionDate < today;
  const past = guides.filter(isPast).sort((a, b) => (b.electionDate ?? "").localeCompare(a.electionDate ?? ""));
  return { upcoming: guides.filter((g) => !isPast(g)), past };
}

/**
 * Whether to look for the next elections on a ballot with nothing left to vote on: once after its
 * latest election ends, then weekly until something new is found.
 */
export function shouldLookAhead(input: {
  status: BallotStatus;
  upcomingCount: number;
  latestPast: string | null;
  lastSearchedAt: number;
  now: number;
}): boolean {
  const { status, upcomingCount, latestPast, lastSearchedAt, now } = input;
  if (status !== "ready" || upcomingCount > 0) return false;
  const searchedSinceElection = latestPast === null || electionToday(lastSearchedAt) > latestPast;
  return !searchedSinceElection || now - lastSearchedAt > LOOK_AHEAD_MS;
}
