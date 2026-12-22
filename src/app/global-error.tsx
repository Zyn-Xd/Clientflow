"use client";
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem", maxWidth: 480, margin: "0 auto", color: "#111827" }}>
        <h1 style={{ fontSize: 24 }}>ClientFlow could not load</h1>
        <p>Please try again. If it keeps happening, come back in a few minutes.</p>
        <button type="button" onClick={() => retry()} style={{ padding: "10px 16px", borderRadius: 8, border: 0, background: "#047857", color: "#fff", fontSize: 14 }}>Try again</button>
      </body>
    </html>
  );
}
