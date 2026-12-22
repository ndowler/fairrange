import Link from "next/link";
import { purchasedReportUrl } from "@/lib/report/fulfill";

export const metadata = { title: "Purchase complete" };

/**
 * Stripe success landing. The webhook fulfills asynchronously, so the report
 * may lag the redirect by a few seconds — refresh handles it.
 */
export default async function PurchaseSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ request?: string; session_id?: string }>;
}) {
  const { request, session_id } = await searchParams;
  const result = await purchasedReportUrl(request, session_id);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      {result.status === "ready" ? (
        <>
          <h1 className="text-2xl font-bold">Your report is ready 🎉</h1>
          <p className="mt-2 text-sm text-slate-600">
            We also emailed you a link that works for 30 days.
          </p>
          <a
            href={result.url}
            className="mt-6 inline-block rounded-md bg-[#0f4c81] px-6 py-3 font-semibold text-white hover:bg-[#0d3f6b]"
          >
            View report & download PDF
          </a>
          <p className="mt-6 text-sm text-slate-500">
            Posting 3+ roles this quarter?{" "}
            <Link href="/pricing" className="underline">Plans start at $29/mo</Link>.
          </p>
        </>
      ) : result.status === "unproven" ? (
        <>
          <h1 className="text-2xl font-bold">We couldn&apos;t confirm this purchase</h1>
          <p className="mt-2 text-sm text-slate-600">
            If you paid, use the report link in your email. It works for 30 days.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">Payment received — finalizing your report</h1>
          <p className="mt-2 text-sm text-slate-600">
            This usually takes a few seconds. Refresh this page, or watch your inbox —
            the report link is emailed the moment it&apos;s ready.
          </p>
        </>
      )}
    </div>
  );
}
