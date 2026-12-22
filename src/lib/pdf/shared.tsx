import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Font, StyleSheet } from "@react-pdf/renderer";

const asset = (...parts: string[]) => path.join(process.cwd(), ...parts);

// The built-in PDF fonts have no naira sign, so Inter is embedded.
Font.register({ family: "Inter", fonts: [{ src: asset("assets/fonts/Inter_400Regular.ttf") }, { src: asset("assets/fonts/Inter_600SemiBold.ttf"), fontWeight: 600 }] });
Font.registerHyphenationCallback((word) => [word]);

export const brandMark = () => readFile(asset("public/brand/mark.png"));

export const pdf = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: "#111827", paddingTop: 44, paddingHorizontal: 44, paddingBottom: 60, lineHeight: 1.45 },
  muted: { color: "#6b7280" },
  bold: { fontWeight: 600 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rule: { borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  footer: { position: "absolute", left: 44, right: 44, bottom: 28, flexDirection: "row", justifyContent: "space-between", alignItems: "center", fontSize: 8, color: "#6b7280" },
  brand: { flexDirection: "row", alignItems: "center", gap: 4 },
  bar: { height: 4, backgroundColor: "#10b981", position: "absolute", top: 0, left: 0, right: 0 },
});
