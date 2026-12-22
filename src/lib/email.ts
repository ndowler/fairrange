import { demoAllowed, integrations } from "@/lib/env";

/**
 * Email delivery: Resend when configured, otherwise logged to the server
 * console (demo mode). Returns true when actually sent via a provider.
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  if (!integrations.resend) {
    if (!demoAllowed()) {
      // Never log bodies in production: they contain access links.
      console.error("[email] RESEND_API_KEY is not set; message not sent.");
      return false;
    }
    console.log(
      `\n[email:demo-mode] To: ${opts.to}\nSubject: ${opts.subject}\n${stripHtml(opts.html)}\n`,
    );
    return false;
  }
  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM ?? "FairRange <onboarding@resend.dev>";
  const { error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
  if (error) {
    console.error("[email] send failed:", error);
    return false;
  }
  return true;
}

function stripHtml(html: string): string {
  return html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
}
