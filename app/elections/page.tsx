import type { Metadata } from "next";
import { MidtermsHome } from "@/components/midterms/MidtermsHome";
import { TrackerShell } from "@/components/midterms/Tracker";
import "./elections.css";

export const metadata: Metadata = {
  title: "Elections: 2026 results",
  description: "Results for every 2026 House, Senate and Governor race and statewide ballot measure, with county maps and a dashboard of the races you follow.",
};

export default async function Page({ searchParams }: PageProps<"/elections">) {
  const state = (await searchParams).state;
  return (
    <TrackerShell map skeleton="overview" current="/elections">
      <MidtermsHome initialState={typeof state === "string" && /^[A-Z]{2}$/.test(state) ? state : null} />
    </TrackerShell>
  );
}
