import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser, isSubscriber } from "@/lib/auth/session";
import { PLAN_PRICES } from "@/lib/payments/stripe";
import { BrandingForm } from "./branding-form";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subscribed?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { q, subscribed } = await searchParams;

  const where: Prisma.ReportWhereInput = {
    reportRequest: { userId: user.id },
    ...(q
      ? {
          reportRequest: {
            userId: user.id,
            OR: [
              { titleInput: { contains: q } },
              { clientLabel: { contains: q } },
              { locationInput: { contains: q } },
              { areaLabel: { contains: q } },
            ],
          },
        }
      : {}),
  };
  const reports = await db.report.findMany({
    where,
    include: { reportRequest: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const subscriber = isSubscriber(user);
  const plan = PLAN_PRICES[user.plan];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      {subscribed ? (
        <div className="mb-6 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Subscription active — unlimited reports, history, and branding are on.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Your reports</h1>
          <p className="text-sm text-slate-500">
            {user.email} ·{" "}
            {subscriber
              ? `${plan?.label ?? user.plan} plan`
              : "no subscription — single reports only"}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/new"
            className="rounded-md bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d3f6b]"
          >
            New report
          </Link>
          <a
            href="/api/dashboard/export"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400"
          >
            Export CSV
          </a>
          <form action="/api/auth/logout" method="post">
            <button className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400">
              Sign out
            </button>
          </form>
        </div>
      </div>

      {!subscriber ? (
        <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          Unlimited reports, history, and your branding on every PDF —{" "}
          <Link href="/pricing" className="font-semibold underline">
            from $29/mo
          </Link>
          .
        </div>
      ) : null}

      <form className="mt-8 flex gap-2" action="/dashboard">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search by title, client label, location…"
          className="w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button className="rounded-md border border-slate-300 px-4 py-2 text-sm">Search</button>
      </form>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Job title</th>
              <th className="py-2 pr-4">Client</th>
              <th className="py-2 pr-4">Location</th>
              <th className="py-2 pr-4">Level</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="py-2 pr-4 text-slate-500">
                  {r.createdAt.toISOString().slice(0, 10)}
                </td>
                <td className="py-2 pr-4 font-medium">{r.reportRequest.titleInput}</td>
                <td className="py-2 pr-4">{r.reportRequest.clientLabel ?? "—"}</td>
                <td className="py-2 pr-4">{r.reportRequest.locationInput}</td>
                <td className="py-2 pr-4">{r.reportRequest.level}</td>
                <td className="py-2 pr-4">
                  <Link href={`/report/${r.id}`} className="text-[#0f4c81] underline">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
            {reports.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No reports yet.{" "}
                  <Link href="/new" className="text-[#0f4c81] underline">
                    Generate your first
                  </Link>
                  .
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {subscriber ? (
        <div className="mt-10 max-w-md rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold">Report branding</h2>
          <p className="mt-1 text-xs text-slate-500">
            Shown in place of FairRange branding on your PDFs.
          </p>
          <BrandingForm initialName={user.brandingName ?? ""} />
        </div>
      ) : null}
    </div>
  );
}
