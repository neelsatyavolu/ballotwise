import type { Metadata } from "next";
import { OfficeView } from "@/components/midterms/OfficeView";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../elections.css";

export const metadata: Metadata = { title: "Governor: 2026 live results" };

export default async function Page({ searchParams }: PageProps<"/elections/governor">) {
  const state = (await searchParams).state;
  return (
    <TrackerShell map skeleton="office" current="/elections/governor">
      <OfficeView office="governor" initialState={typeof state === "string" && /^[A-Z]{2}$/.test(state) ? state : null} />
    </TrackerShell>
  );
}
