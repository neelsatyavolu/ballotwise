import type { Metadata } from "next";
import { Suspense } from "react";
import { SharedDashboard } from "@/components/midterms/decision/Pages";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../../elections.css";

export const metadata: Metadata = { title: "Shared dashboard: 2026 elections" };

export default function Page() {
  return (
    <TrackerShell current="/elections/dashboards">
      <Suspense>
        <SharedDashboard />
      </Suspense>
    </TrackerShell>
  );
}
