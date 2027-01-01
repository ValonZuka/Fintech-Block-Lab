import { BookOpen, Landmark } from "lucide-react";

import { LabPageHeader } from "@/components/lab/LabPageHeader";
import { REGULATORY_DATA, translate, type Language } from "@/lib/lab-data";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", key: "reg_filter_all" },
  { id: "eu", key: "reg_filter_eu" },
  { id: "uk", key: "reg_filter_uk" },
  { id: "us", key: "reg_filter_us" },
  { id: "xk", key: "reg_filter_xk" },
] as const;

export function RegulatoryMatrix({
  language,
  filter,
  onFilterChange,
}: {
  language: Language;
  filter: string;
  onFilterChange: (filter: string) => void;
}) {
  const t = (key: string) => translate(language, key);
  const rows =
    filter === "all" ? REGULATORY_DATA : REGULATORY_DATA.filter((row) => row.filter === filter);

  return (
    <div className="lab-enter space-y-6">
      <LabPageHeader
        language={language}
        eyebrow="04 · POLICY / ACCOUNTING"
        title="reg_section"
        subtitle="reg_subtitle"
        badges={["badge_mica", "badge_tfr", "badge_ifrs"]}
      />

      <section className="rounded-xl border bg-card p-5 md:p-6">
        <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-md border bg-elevated p-2 text-primary">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">{t("reg_filter_label")}</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {rows.length} {t("reg_rows")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 rounded-md border bg-elevated p-1">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => onFilterChange(item.id)}
                className={cn(
                  "rounded px-2.5 py-1.5 text-[11px] font-medium",
                  filter === item.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="border-b bg-elevated/70 text-left text-muted-foreground">
                <th className="micro-label px-4 py-3">{t("reg_col_jurisdiction")}</th>
                <th className="micro-label px-4 py-3">{t("reg_col_regulation")}</th>
                <th className="micro-label px-4 py-3">{t("reg_col_status")}</th>
                <th className="micro-label px-4 py-3">{t("reg_col_accounting")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.jurisdiction}-${row.regulation}`}
                  className="border-b last:border-0 hover:bg-elevated/40"
                >
                  <td className="financial-number px-4 py-3 text-muted-foreground">
                    {row.jurisdiction}
                  </td>
                  <td className="px-4 py-3 font-medium">{row.regulation}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} language={language} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{row.accounting}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
          <BookOpen className="h-3.5 w-3.5" />
          <span>MiCA · TFR · PSD2/PSD3 · DAC8 · FCA · FinCEN · CBK · IFRS / GAAP</span>
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ status, language }: { status: string; language: Language }) {
  const t = (key: string) => translate(language, key);
  const className =
    status === "active"
      ? "border-success/30 bg-success/10 text-success"
      : status === "transition"
        ? "border-warning/30 bg-warning/10 text-warning"
        : "border-input bg-muted text-muted-foreground";
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold",
        className,
      )}
    >
      {t(`reg_status_${status}`)}
    </span>
  );
}
