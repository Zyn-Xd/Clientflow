import "server-only";
import { Document, Image, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";
import { cellText, type Report } from "@/lib/reports";
import type { Workspace } from "@/types/domain";
import { brandMark, pdf } from "./shared";

export const PDF_ROW_LIMIT = 1500;

export async function renderReportPdf(report: Report, workspace: Workspace) {
  const mark = await brandMark();
  const right = (type: string) => type === "money" || type === "number";
  const width = (type: string) => (type === "text" ? { flex: 1.4 } : { flex: 1 });
  const cells = (values: string[], style: Record<string, string | number>) => report.columns.map((c, i) => <Text key={c.label} style={[width(c.type), { textAlign: right(c.type) ? "right" : "left", paddingRight: right(c.type) ? 0 : 6 }, style]}>{values[i]}</Text>);
  return renderToBuffer(
    <Document title={`${report.title} report`} author={workspace.name} creator="ClientFlow">
      <Page size="A4" orientation={report.columns.length > 5 ? "landscape" : "portrait"} style={pdf.page}>
        <View style={pdf.bar} fixed />
        <Text style={[pdf.bold, { fontSize: 18, lineHeight: 1.3 }]}>{report.title}</Text>
        <Text>{workspace.name}{workspace.is_demo ? " (demo data)" : ""}</Text>
        <Text style={pdf.muted}>{report.period}</Text>
        <View style={[pdf.row, { marginTop: 18, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#e5e7eb" }]}>
          {report.summary.map(([label, value]) => <View key={label} style={{ flex: 1, paddingRight: 8 }}><Text style={pdf.muted}>{label}</Text><Text style={[pdf.bold, { fontSize: 11.5 }]}>{value}</Text></View>)}
        </View>
        <Text style={[pdf.muted, { marginTop: 10, fontSize: 8.5 }]}>{report.definition}</Text>
        <View style={[{ flexDirection: "row", marginTop: 16, paddingBottom: 5 }, pdf.rule]} fixed>{cells(report.columns.map((c) => c.label), pdf.muted)}</View>
        {report.rows.slice(0, PDF_ROW_LIMIT).map((row, i) => (
          <View key={i} style={{ flexDirection: "row", paddingVertical: 4.5, borderBottomWidth: 0.5, borderBottomColor: "#f3f4f6", fontSize: 8.5 }} wrap={false}>{cells(row.map((v, j) => cellText(v, report.columns[j].type, workspace.currency)), {})}</View>
        ))}
        {report.rows.length > PDF_ROW_LIMIT && <Text style={{ marginTop: 12 }}>First {PDF_ROW_LIMIT} of {report.rows.length} rows. Totals above cover all of them. Use the CSV export for the full list.</Text>}
        <View style={pdf.footer} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not HTML */}
          <View style={pdf.brand}><Image src={mark} style={{ width: 11, height: 11 }} /><Text>Made with ClientFlow</Text></View>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>,
  );
}
