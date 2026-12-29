import { translate, type Language } from "@/lib/lab-data";

export function LabPageHeader({
  language,
  eyebrow,
  title,
  subtitle,
  badges = [],
}: {
  language: Language;
  eyebrow: string;
  title: string;
  subtitle: string;
  badges?: string[];
}) {
  return (
    <section className="rounded-xl border bg-card/80 p-5 md:p-6">
      <div className="micro-label text-primary">{eyebrow}</div>
      <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            {translate(language, title)}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {translate(language, subtitle)}
          </p>
        </div>
        {badges.length > 0 ? (
          <div className="flex max-w-xl flex-wrap gap-1.5 lg:justify-end">
            {badges.map((badge) => (
              <span
                key={badge}
                className="micro-label rounded border bg-elevated px-2 py-1 text-muted-foreground"
              >
                {translate(language, badge)}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
