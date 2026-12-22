import { after, NextResponse, type NextRequest } from "next/server";
import { appUrl } from "@/lib/env";
import { dispatchNotificationEmails } from "@/lib/email/notifications";
import { getSharedInvoice } from "@/lib/invoice-document";
import { processTransaction } from "@/lib/payments/process";

/** Where Flutterwave returns the payer. The query string is a hint only; the result comes from verification. */
export async function GET(request: NextRequest, { params }: RouteContext<"/i/[token]/pay">) {
  const { token } = await params;
  const query = request.nextUrl.searchParams, id = query.get("transaction_id"), txRef = query.get("tx_ref");
  const back = (result: string) => NextResponse.redirect(`${appUrl()}/i/${encodeURIComponent(token)}?payment=${result}`);
  if (!(await getSharedInvoice(token))) return NextResponse.redirect(`${appUrl()}/`);
  if (!id || !txRef) return back("cancelled");
  try {
    const outcome = await processTransaction(id, txRef);
    if (outcome === "recorded") after(dispatchNotificationEmails);
    return back(outcome === "recorded" || outcome === "duplicate" ? "confirmed" : outcome === "failed" ? "failed" : outcome === "pending" ? "pending" : "review");
  } catch {
    return back("pending"); // the webhook will settle it
  }
}
