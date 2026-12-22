import { currentUser, isSubscriber } from "@/lib/auth/session";
import { RangeWizard } from "./wizard";

export const metadata = { title: "Get a salary range" };

export default async function NewReportPage() {
  const user = await currentUser();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">Get a documented salary range</h1>
      <p className="mt-1 text-sm text-slate-500">
        Title + location + level → range, methodology, and your state&apos;s
        compliance checklist.
      </p>
      <RangeWizard subscriber={isSubscriber(user)} email={user?.email ?? null} />
    </div>
  );
}
