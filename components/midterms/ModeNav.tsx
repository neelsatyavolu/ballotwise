"use client";

import Link from "@/components/Link";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Companion } from "./Companion";
import { MockElection } from "./MockElection";

const MODES = [
  { href: "/elections", label: "Overview" },
  { href: "/elections/near-you", label: "Near you" },
  { href: "/elections/senate", label: "Senate" },
  { href: "/elections/house", label: "House" },
  { href: "/elections/governor", label: "Governor" },
  { href: "/elections/measures", label: "Ballot measures" },
  { href: "/elections/early-vote", label: "Early vote" },
  { href: "/elections/forecast", label: "Forecast" },
  { href: "/elections/past", label: "Past results" },
  { href: "/elections/dashboards", label: "Dashboards" },
  { href: "/elections/search", label: "Search" },
  // Only offered on wide screens (see .mt-mode-wide), where the three dashboards fit side by side.
  { href: "/elections/side-by-side", label: "Side by side", wide: true },
] as const;

export type ModeHref = (typeof MODES)[number]["href"];

const noSubscribe = () => () => {};
const findSlot = () => document.getElementById("header-slot");

/**
 * The tracker's screens: the overview, one election-night screen per office, and all three side by side.
 * On wide screens the tabs move up into the site header to save vertical space; the in-page copy is then hidden.
 */
export function ModeNav({ current }: { current?: ModeHref }) {
  // The header's slot is outside React's tree for this page; read it once the page is in the browser.
  const slot = useSyncExternalStore(noSubscribe, findSlot, () => null);
  const tabs = (moved: boolean) => (
    <nav className={`mt-modes${moved ? " in-header" : slot ? " moved" : ""}`} aria-label="Results by office">
      {MODES.map((m) => (
        <Link key={m.href} href={m.href} className={"wide" in m ? "mt-mode-wide" : undefined} aria-current={m.href === current ? "page" : undefined}>
          {m.label}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      {tabs(false)}
      {slot && createPortal(tabs(true), slot)}
      <MockElection />
      <Companion />
    </>
  );
}
