import "server-only";
import { Resend } from "resend";
import { emailConfig } from "@/lib/env";

type Message = { to: string; subject: string; html: string; text: string; fromName?: string; replyTo?: string | null; attachments?: { filename: string; content: Buffer }[] };
export type SendResult = "sent" | "not_configured" | "failed";

/** Every caller must handle all three outcomes; an unsent email is never reported as sent. */
export async function sendEmail({ to, subject, html, text, fromName, replyTo, attachments }: Message): Promise<SendResult> {
  const config = emailConfig();
  if (!config) return "not_configured";
  const address = /<([^>]+)>/.exec(config.from)?.[1] ?? config.from;
  // quotes, angle brackets and line breaks would let a business name alter the header
  const from = fromName ? `"${fromName.replace(/["<>\\\r\n]/g, "")} via ClientFlow" <${address}>` : config.from;
  try {
    const { error } = await new Resend(config.apiKey).emails.send({ from, to, subject: subject.replace(/[\r\n]+/g, " "), html, text, replyTo: replyTo ?? undefined, attachments });
    if (error) console.error("[email]", error.name);
    return error ? "failed" : "sent";
  } catch {
    console.error("[email] request failed");
    return "failed";
  }
}
