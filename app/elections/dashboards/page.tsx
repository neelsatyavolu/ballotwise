import type { Metadata } from "next";
import { DashboardsHome } from "@/components/midterms/decision/Pages";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../elections.css";

export const metadata: Metadata = { title: "Dashboards: 2026 elections" };

export default function Page() {
  return (
    <TrackerShell current="/elections/dashboards">
      <DashboardsHome />
    </TrackerShell>
  );
}
