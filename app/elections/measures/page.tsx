import type { Metadata } from "next";
import { OfficeView } from "@/components/midterms/OfficeView";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../elections.css";

export const metadata: Metadata = { title: "Ballot measures: 2026 live results" };

export default async function Page({ searchParams }: PageProps<"/elections/measures">) {
  const state = (await searchParams).state;
  return (
    <TrackerShell map skeleton="office" current="/elections/measures">
      <OfficeView office="measure" initialState={typeof state === "string" && /^[A-Z]{2}$/.test(state) ? state : null} />
    </TrackerShell>
  );
}
