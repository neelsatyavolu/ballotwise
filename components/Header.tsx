"use client";

import Link from "@/components/Link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/client";
import { useAccount } from "./AccountProvider";

export function Header() {
  const { user, loading, refresh } = useAccount();
  const router = useRouter();
  const path = usePathname();

  // The catalog is what every tracker screen needs. Fetch it once the home page is idle so the click doesn't wait on it.
  useEffect(() => {
    if (path !== "/") return;
    const run = () => {
      void import("@/components/midterms/hooks").then((m) => m.warmLive(["/api/midterms", "/api/midterms/forecast"]));
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(run, 1200);
    return () => clearTimeout(id);
  }, [path]);

  async function signOut() {
    await api("/api/account/signout", { method: "POST" }).catch(() => {});
    await refresh();
    router.push("/");
  }

  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="Ballotwise home" prefetch={false}>
          <span className="brand-mark" aria-hidden />
          Ballotwise
        </Link>
        {/* Pages can put their own section tabs here (the elections tracker does, on wide screens). */}
        <div id="header-slot" className="header-slot" />
        <nav className="nav" aria-label="Main">
          <Link href="/elections" className="section-link" aria-current={path.startsWith("/elections") ? "page" : undefined}>Elections</Link>
          <Link href="/method" className="wide-only section-link" prefetch={false} aria-current={path === "/method" ? "page" : undefined}>How it works</Link>
          {loading ? null : user ? (
            <>
            <Link href="/ballot" aria-current={path === "/ballot" ? "page" : undefined}>My ballot</Link>
            <button type="button" className="btn quiet" onClick={signOut}>
              Sign out
            </button>
            </>
          ) : (
            <>
              {/* On the narrowest phones, sign-in is one tap away on the create-account page. */}
              <Link href="/signin" className="roomy-only" prefetch={false}>Sign in</Link>
              <Link href="/signup" className="btn" prefetch={false}>
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
