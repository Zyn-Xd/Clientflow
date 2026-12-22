import { getSharedInvoice } from "@/lib/invoice-document";
import { pdfResponse, renderInvoicePdf } from "@/lib/pdf/invoice";

export async function GET(_: Request, { params }: RouteContext<"/i/[token]/pdf">) {
  const invoice = await getSharedInvoice((await params).token);
  if (!invoice) return new Response("Not found", { status: 404 });
  return pdfResponse(await renderInvoicePdf(invoice), `${invoice.number}.pdf`);
}
