import { getContext } from "@/lib/auth";
import { getInvoiceDocument } from "@/lib/invoice-document";
import { pdfResponse, renderInvoicePdf } from "@/lib/pdf/invoice";

export async function GET(_: Request, { params }: RouteContext<"/invoices/[id]/pdf">) {
  const context = await getContext();
  if (!context?.can("invoices.view")) return new Response("Not found", { status: 404 });
  const found = await getInvoiceDocument(context.supabase, context.workspace, (await params).id);
  if (!found) return new Response("Not found", { status: 404 });
  return pdfResponse(await renderInvoicePdf(found.document), `${found.document.number}.pdf`);
}
