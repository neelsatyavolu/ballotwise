import type { Metadata } from "next";
import { ModeNav } from "@/components/midterms/ModeNav";
import { PastMap } from "@/components/midterms/past/PastMap";
import "../elections.css";
import "./past.css";

export const metadata: Metadata = {
  title: "Past results: maps of 2016 to 2026",
  description: "Every precinct's vote for president in 2016, 2020 and 2024, and for Senate and governor in 2018, plus 2026 by county and by precinct where they are out, on one zoomable map.",
};

export default function Page() {
  return (
    <div className="wrap mt mt-past-page">
      <ModeNav current="/elections/past" />
      <PastMap />
    </div>
  );
}
