import type { Metadata } from "next";
import { SideBySide } from "@/components/midterms/SideBySide";
import { TrackerShell } from "@/components/midterms/Tracker";
import "../elections.css";

export const metadata: Metadata = { title: "Senate, House and Governors side by side: 2026 live results" };

export default function Page() {
  return (
    <TrackerShell map skeleton="columns" current="/elections/side-by-side">
      <SideBySide />
    </TrackerShell>
  );
}
