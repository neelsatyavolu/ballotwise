import type { BallotStatus } from "./store";

/** How long a ballot with nothing upcoming waits before looking for its next elections again. */
export const LOOK_AHEAD_MS = 7 * 86_400_000;
/** While the next election is still far off, how often to look again for contests that have since qualified. */
export const FAR_RECHECK_MS = 30 * 86_400_000;
/** An election further out than this may still gain contests: candidates file and measures qualify closer to it. */
const FAR_ELECTION_MS = 60 * 86_400_000;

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

/** The nearest dated election among upcoming contests. */
export function nextElectionDate(upcoming: readonly { electionDate: string | null }[]): string | null {
  const dates = upcoming.map((g) => g.electionDate).filter((d): d is string => d !== null).sort();
  return dates[0] ?? null;
}

/**
 * Whether to search the address again. With nothing left to vote on: once after the latest election ends,
 * then weekly until something is found. While the next election is more than 60 days off: monthly, since
 * candidates file and measures qualify as it nears.
 */
export function shouldLookAhead(input: {
  status: BallotStatus;
  upcomingCount: number;
  /** The nearest upcoming election date, if any is dated. */
  nextUpcoming: string | null;
  latestPast: string | null;
  lastSearchedAt: number;
  now: number;
}): boolean {
  const { status, upcomingCount, nextUpcoming, latestPast, lastSearchedAt, now } = input;
  if (status !== "ready") return false;
  if (upcomingCount > 0) {
    const far = nextUpcoming !== null && Date.parse(`${nextUpcoming}T12:00:00Z`) - now > FAR_ELECTION_MS;
    return far && now - lastSearchedAt > FAR_RECHECK_MS;
  }
  const searchedSinceElection = latestPast === null || electionToday(lastSearchedAt) > latestPast;
  return !searchedSinceElection || now - lastSearchedAt > LOOK_AHEAD_MS;
}
