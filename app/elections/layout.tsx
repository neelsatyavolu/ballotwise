import { CallPopups } from "@/components/midterms/CallPopups";
import { ZoneRoot } from "@/components/midterms/ZoneRoot";
import { DeskProvider } from "@/components/midterms/desk";
import { currentUser } from "@/lib/auth/session";
import { hasDdhqSession } from "@/lib/ddhq/vault";
import { db } from "@/lib/env";
import "./terminal.css";

/** Every tracker screen shows its times in the viewer's own zone, and pops up a note when a race is called. */
export default async function ElectionsLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const owner = user && await hasDdhqSession(db(), user.id) ? user.id : null;
  return (
    <DeskProvider owner={owner}>
      {/* Marks the tracker's pages for terminal.css; display: contents keeps it out of layout. */}
      <div className="mt-zone" style={{ display: "contents" }}>
        <ZoneRoot>{children}</ZoneRoot>
        <CallPopups />
      </div>
    </DeskProvider>
  );
}
