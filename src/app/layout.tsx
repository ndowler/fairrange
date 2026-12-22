import type { Metadata } from "next";
import Link from "next/link";
import { EB_Garamond, Lato, Geist_Mono } from "next/font/google";
import { currentUser } from "@/lib/auth/session";
import { BLS_CITATION, DISCLAIMER, ONET_ATTRIBUTION, RULES_NOTICE } from "@/lib/legal";
import { REVIEWED_AT } from "@/data/compliance-rules";
import "./globals.css";

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["300", "400", "700"],
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "FairRange — documented salary ranges for job postings",
    template: "%s · FairRange",
  },
  description:
    "Turn a job title, location, and experience level into a documented salary range anchored in US government wage data — with the pay-transparency compliance checklist for your state.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();

  return (
    <html
      lang="en"
      className={`${garamond.variable} ${lato.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-foreground">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
          <nav
            aria-label="Main"
            className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3"
          >
            <Link
              href="/"
              className="font-display text-2xl font-bold tracking-tight text-brand"
            >
              FairRange
            </Link>
            <div className="flex items-center gap-5 text-sm">
              <Link href="/new" className="hidden transition-colors hover:text-brand sm:inline">
                Get a range
              </Link>
              <Link href="/checker" className="hidden transition-colors hover:text-brand sm:inline">
                Free posting check
              </Link>
              <Link
                href="/pay-transparency"
                className="hidden transition-colors hover:text-brand md:inline"
              >
                State laws
              </Link>
              <Link href="/pricing" className="transition-colors hover:text-brand">
                Pricing
              </Link>
              {user ? (
                <Link
                  href="/dashboard"
                  className="rounded-md bg-brand px-3 py-1.5 font-medium text-white transition-colors hover:bg-brand-dark"
                >
                  Dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-md border border-brand px-3 py-1.5 font-medium text-brand transition-colors hover:bg-brand-faint"
                >
                  Sign in
                </Link>
              )}
            </div>
          </nav>
        </header>

        <p className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
          Portfolio demo: nothing is for sale. Wage figures are made-up fixture data unless a
          report says otherwise. {RULES_NOTICE} Rules as of {REVIEWED_AT}. Not legal advice.
        </p>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <div className="grid gap-8 sm:grid-cols-3">
              <div>
                <p className="font-display text-lg font-bold text-brand">FairRange</p>
                <p className="mt-2 max-w-xs text-sm text-slate-600">
                  Documented salary ranges with the method and data source shown.
                </p>
              </div>
              <nav aria-label="Footer product" className="text-sm">
                <p className="font-semibold text-slate-700">Product</p>
                <ul className="mt-2 space-y-1.5 text-slate-600">
                  <li><Link href="/new" className="hover:text-brand">Get a range</Link></li>
                  <li><Link href="/checker" className="hover:text-brand">Free posting check</Link></li>
                  <li><Link href="/pricing" className="hover:text-brand">Pricing</Link></li>
                </ul>
              </nav>
              <nav aria-label="Footer compliance" className="text-sm">
                <p className="font-semibold text-slate-700">Compliance</p>
                <ul className="mt-2 space-y-1.5 text-slate-600">
                  <li>
                    <Link href="/pay-transparency" className="hover:text-brand">
                      Pay-transparency laws by state
                    </Link>
                  </li>
                </ul>
              </nav>
            </div>
            <div className="mt-8 space-y-3 border-t border-slate-200 pt-6 text-xs text-slate-500">
              <p className="font-medium text-slate-600">{DISCLAIMER}</p>
              <p>{BLS_CITATION}</p>
              <p>{ONET_ATTRIBUTION}</p>
              <p>© {new Date().getFullYear()} FairRange</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
