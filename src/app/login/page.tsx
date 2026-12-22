import { LoginForm } from "./form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">
        We&apos;ll email you a sign-in link — no password.
      </p>
      {error ? (
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error === "expired"
            ? "That sign-in link expired or was already used. Request a fresh one."
            : "Sign-in failed — request a fresh link."}
        </p>
      ) : null}
      <LoginForm />
    </div>
  );
}
