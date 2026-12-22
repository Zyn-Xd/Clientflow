import "server-only";

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** One plain layout for every message. All values are escaped here, so callers pass raw text. */
export function renderEmail({ heading, paragraphs, button, footer }: { heading: string; paragraphs: string[]; button?: { label: string; url: string }; footer?: string }) {
  const e = escapeHtml;
  const html = `<!doctype html><html><body style="margin:0;background:#f9fafb;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111827">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border:1px solid #e5e7eb;border-top:4px solid #10b981;border-radius:12px"><tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font-size:20px">${e(heading)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;white-space:pre-line">${e(p)}</p>`).join("\n")}
${button ? `<p style="margin:24px 0 8px"><a href="${e(button.url)}" style="display:inline-block;background:#047857;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px">${e(button.label)}</a></p>` : ""}
</td></tr></table><p style="font-size:12px;color:#6b7280;max-width:520px">${e(footer ?? "Sent with ClientFlow")}</p></td></tr></table></body></html>`;
  const text = [heading, ...paragraphs, button && `${button.label}: ${button.url}`, footer ?? "Sent with ClientFlow"].filter(Boolean).join("\n\n");
  return { html, text };
}
