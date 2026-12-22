import { Container, Lede } from "./sections";

export function LegalPage({ title, sections }: { title: string; sections: { title: string; body: string[] }[] }) {
  return (
    <>
      <Lede title={title} />
      <Container className="pb-20 sm:pb-28">
        <div className="max-w-3xl">
          <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-base text-amber-900"><strong className="font-semibold">Draft, not yet in force.</strong> This text describes how the software works, but a qualified lawyer has not reviewed it. Items in [square brackets] must be completed before launch.</p>
          {sections.map((s, i) => <section key={s.title} className="mt-10"><h2 className="text-xl font-semibold">{i + 1}. {s.title}</h2>{s.body.map((p) => <p key={p} className="mt-3 text-base text-gray-700">{p}</p>)}</section>)}
        </div>
      </Container>
    </>
  );
}
