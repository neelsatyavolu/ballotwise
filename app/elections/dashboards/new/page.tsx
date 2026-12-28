import type { Metadata } from "next";
import { Suspense } from "react";
import { NewDashboard } from "@/components/midterms/decision/Pages";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../../elections.css";

export const metadata: Metadata = { title: "New dashboard: 2026 elections" };

export default function Page() {
  return (
    <TrackerShell current="/elections/dashboards">
      <Suspense>
        <NewDashboard />
      </Suspense>
    </TrackerShell>
  );
}
