export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children && <p className="mt-1.5 text-sm text-muted [&_a]:font-medium [&_a]:text-brand-700 [&_a:hover]:underline">{children}</p>}
    </div>
  );
}
