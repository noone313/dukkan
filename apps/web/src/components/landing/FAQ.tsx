'use client';

export function FAQ({ ar, c }: { ar: boolean; c: { faq: { title: string; items: readonly { q: string; a: string }[] } } }) {
  return (
    <section id="faq" className="py-20 bg-background">
      <div className="mx-auto max-w-3xl px-4">
        <h2 className="text-center text-3xl font-bold tracking-tight mb-12">{c.faq.title}</h2>
        <div className="space-y-3">
          {c.faq.items.map((item, i) => (
            <details
              key={i}
              className="group rounded-xl border border-border bg-card p-5 open:border-primary/50 transition"
            >
              <summary className="flex cursor-pointer items-start justify-between gap-4 text-start font-semibold text-foreground marker:hidden">
                <span>{item.q}</span>
                <svg
                  className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                  fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
