import "server-only";
import { Document, Image, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { statusLabel } from "@/lib/options";
import { publicUrl } from "@/lib/storage-url";
import type { InvoiceDocument } from "@/types/domain";
import { brandMark, pdf } from "./shared";

async function loadLogo(path: string | null) {
  const url = publicUrl("branding", path);
  if (!url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
  } catch {
    return null; // an invoice without its logo is better than no invoice
  }
}

export async function renderInvoicePdf(d: InvoiceDocument) {
  const [logo, mark] = await Promise.all([loadLogo(d.business.logo_path), brandMark()]);
  const money = (n: number) => formatMoney(n, d.currency);
  const balance = d.status === "cancelled" ? 0 : Math.max(d.total - d.amount_paid, 0);
  const totals: [string, string, boolean?][] = [["Subtotal", money(d.subtotal)]];
  if (d.discount_amount > 0) totals.push(["Discount", `-${money(d.discount_amount)}`]);
  if (d.tax_rate > 0) totals.push([`Tax (${d.tax_rate}%)`, money(d.tax_amount)]);
  totals.push(["Total", money(d.total), true]);
  if (d.amount_paid > 0) totals.push(["Paid", `-${money(d.amount_paid)}`], ["Balance due", money(balance), true]);
  const lines = (values: (string | null | undefined)[]) => values.filter(Boolean).map((v) => <Text key={v} style={pdf.muted}>{v}</Text>);
  const statusColor = { paid: "#047857", overdue: "#b91c1c", cancelled: "#b91c1c" }[d.status as string] ?? "#374151";

  return renderToBuffer(
    <Document title={`Invoice ${d.number}`} author={d.business.name} creator="ClientFlow">
      <Page size="A4" style={pdf.page}>
        <View style={pdf.bar} fixed />
        <View style={[pdf.row, { alignItems: "flex-start" }]}>
          <View style={{ maxWidth: 280 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not HTML */}
            {logo && <Image src={logo} style={{ maxHeight: 44, maxWidth: 140, objectFit: "contain", marginBottom: 8, alignSelf: "flex-start" }} />}
            <Text style={[pdf.bold, { fontSize: 12 }]}>{d.business.name}</Text>
            {lines([d.business.address, d.business.email, d.business.phone])}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[pdf.bold, { fontSize: 20, lineHeight: 1.2 }]}>Invoice</Text>
            <Text style={pdf.muted}>{d.number}</Text>
            <Text style={[pdf.bold, { color: statusColor, marginTop: 3 }]}>{statusLabel(d.status)}</Text>
          </View>
        </View>
        <View style={[pdf.row, { marginTop: 26, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#e5e7eb" }]}>
          <View style={{ width: "55%" }}><Text style={[pdf.muted, { marginBottom: 2 }]}>Billed to</Text><Text style={pdf.bold}>{d.bill_to.name}</Text>{lines([d.bill_to.company, d.bill_to.address, d.bill_to.email, d.bill_to.phone])}</View>
          <View><Text style={[pdf.muted, { marginBottom: 2 }]}>Issued</Text><Text>{formatDate(d.issue_date)}</Text></View>
          <View><Text style={[pdf.muted, { marginBottom: 2 }]}>Due</Text><Text>{formatDate(d.due_date)}</Text></View>
        </View>
        <View style={[pdf.row, pdf.rule, { marginTop: 18, paddingBottom: 6 }]} fixed>
          <Text style={[pdf.muted, { flex: 1 }]}>Description</Text><Text style={[pdf.muted, { width: 60, textAlign: "right" }]}>Quantity</Text><Text style={[pdf.muted, { width: 95, textAlign: "right" }]}>Unit price</Text><Text style={[pdf.muted, { width: 100, textAlign: "right" }]}>Amount</Text>
        </View>
        {d.items.map((item, i) => (
          <View key={i} style={[pdf.row, { paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: "#f3f4f6" }]} wrap={false}>
            <Text style={{ flex: 1, paddingRight: 10 }}>{item.description}</Text><Text style={{ width: 60, textAlign: "right" }}>{item.quantity}</Text><Text style={{ width: 95, textAlign: "right" }}>{money(item.unit_price)}</Text><Text style={{ width: 100, textAlign: "right" }}>{money(item.amount)}</Text>
          </View>
        ))}
        <View style={{ marginTop: 12, marginLeft: "auto", width: 230 }} wrap={false}>
          {totals.map(([label, value, strong]) => <View key={label} style={[pdf.row, { paddingVertical: 3 }]}><Text style={strong ? [pdf.bold, { fontSize: 11 }] : pdf.muted}>{label}</Text><Text style={strong ? [pdf.bold, { fontSize: 11 }] : pdf.muted}>{value}</Text></View>)}
        </View>
        {d.payment_instructions && <View style={{ marginTop: 24 }} wrap={false}><Text style={[pdf.bold, { marginBottom: 2 }]}>How to pay</Text><Text style={{ color: "#4b5563" }}>{d.payment_instructions}</Text></View>}
        {d.notes && <View style={{ marginTop: 14 }} wrap={false}><Text style={[pdf.bold, { marginBottom: 2 }]}>Notes</Text><Text style={{ color: "#4b5563" }}>{d.notes}</Text></View>}
        <View style={pdf.footer} fixed>
          <Text style={{ maxWidth: 340 }}>{[d.footer, d.business.is_demo && "Demo invoice: not a real bill."].filter(Boolean).join(" ")}</Text>
          <View style={pdf.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={mark} style={{ width: 11, height: 11 }} /><Text>Made with ClientFlow</Text><Text render={({ pageNumber, totalPages }) => (totalPages > 1 ? `  ${pageNumber}/${totalPages}` : "")} />
          </View>
        </View>
      </Page>
    </Document>,
  );
}

export const pdfResponse = (buffer: Buffer, filename: string) =>
  new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename.replace(/[^\w.-]+/g, "-")}"`, "Cache-Control": "private, no-store" } });
