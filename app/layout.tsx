import type { Metadata } from "next";
import Link from "@/components/Link";
import Script from "next/script";
import { Archivo, Inter, Public_Sans } from "next/font/google";
import { AccountProvider } from "@/components/AccountProvider";
import { Header } from "@/components/Header";
import { TermsGate } from "@/components/TermsGate";
import "./globals.css";

// Archivo, at normal and condensed widths, sets the voter guide and the shared header. Inter and Public Sans
// belong to the elections tracker's terminal styles, so they aren't preloaded on every page.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const sans = Public_Sans({ variable: "--font-sans", subsets: ["latin"], preload: false });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  title: { default: "Ballotwise: a nonpartisan guide to any race", template: "%s · Ballotwise" },
  description:
    "Look up any race and see where every candidate stands, side by side, with a link for every fact. Answer a few questions to see who agrees with you most.",
  metadataBase: new URL("https://ballotwise.xanom.co"),
  openGraph: { type: "website", siteName: "Ballotwise" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${sans.variable} ${inter.variable}`}>
      <body>
        <AccountProvider>
          <Header />
          <main>
            <TermsGate>{children}</TermsGate>
          </main>
          <footer className="site-footer">
            <div className="wrap">
              <span>Ballotwise is nonpartisan and not affiliated with any campaign, party, or election office.</span>
              <span className="footer-links">
                {/* Not prefetched: every page view would otherwise render each of these on the server. */}
                <Link href="/elections" prefetch={false}>Elections</Link>
                <Link href="/method" prefetch={false}>How it works</Link>
                <Link href="/terms" prefetch={false}>Terms</Link>
                <Link href="/privacy" prefetch={false}>Privacy</Link>
                <Link href="/account" prefetch={false}>Account</Link>
              </span>
            </div>
          </footer>
        </AccountProvider>
        <Script src="https://analytics.n3el.dev/p.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
