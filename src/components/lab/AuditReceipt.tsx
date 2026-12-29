import { useState } from "react";
import { Check, Copy, ExternalLink, FileCheck2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { translate, type Language } from "@/lib/lab-data";
import type { AuditEntry } from "@/lib/lab-logic";

export function AuditReceipt({ entry, language }: { entry: AuditEntry; language: Language }) {
  const t = (key: string) => translate(language, key);
  const [copiedField, setCopiedField] = useState("");

  async function copyValue(field: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
    } catch {
      setCopiedField("");
    }
  }

  return (
    <section className="print-receipt relative overflow-hidden rounded-xl border bg-elevated/60 p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 top-10 select-none font-mono text-5xl font-bold tracking-[0.2em] text-foreground/5"
      >
        AQUILYNX
      </div>

      <div className="relative flex items-start justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md border border-primary/30 bg-primary/10 p-2 text-primary">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">{t("eb_travelrule_title")}</h3>
            <p className="print-muted mt-1 text-[11px] text-muted-foreground">
              {entry.invoiceId} · {entry.edd}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
          {entry.mode === "sepolia" ? t("eb_sepolia") : t("eb_simulation")}
        </span>
      </div>

      <dl className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs md:grid-cols-3">
        <div>
          <dt className="micro-label print-muted text-muted-foreground">{t("eb_recipient")}</dt>
          <dd className="mt-1 font-medium">{entry.recipient}</dd>
        </div>
        <div>
          <dt className="micro-label print-muted text-muted-foreground">{t("eb_amount")}</dt>
          <dd className="financial-number mt-1 text-primary">€{entry.amount.toFixed(2)}</dd>
        </div>
        <div>
          <dt className="micro-label print-muted text-muted-foreground">{t("eb_block_label")}</dt>
          <dd className="financial-number mt-1">{entry.block.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt className="micro-label print-muted text-muted-foreground">{t("eb_gas_label")}</dt>
          <dd className="financial-number mt-1">{entry.gas}</dd>
        </div>
        <div className="col-span-2">
          <dt className="micro-label print-muted text-muted-foreground">{t("eb_date")}</dt>
          <dd className="financial-number mt-1">{new Date(entry.timestamp).toLocaleString()}</dd>
        </div>
      </dl>

      <div className="relative mt-5 space-y-3 border-t pt-4">
        <HashRow
          label={t("eb_hash_label")}
          value={entry.travelHash}
          copied={copiedField === "travel"}
          copyLabel={t("eb_copy")}
          copiedLabel={t("eb_copied")}
          onCopy={() => copyValue("travel", entry.travelHash)}
        />
        <HashRow
          label={t("eb_tx_label")}
          value={entry.txHash}
          copied={copiedField === "tx"}
          copyLabel={t("eb_copy")}
          copiedLabel={t("eb_copied")}
          onCopy={() => copyValue("tx", entry.txHash)}
        />
      </div>

      <div className="relative mt-4 border-t pt-4 text-xs">
        {entry.mode === "sepolia" ? (
          <a
            href={`https://sepolia.etherscan.io/tx/${entry.txHash}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
          >
            {t("eb_verify_link")}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <p className="print-muted text-muted-foreground">{t("eb_simulated_note")}</p>
        )}
      </div>
    </section>
  );
}

function HashRow({
  label,
  value,
  copied,
  copyLabel,
  copiedLabel,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  copyLabel: string;
  copiedLabel: string;
  onCopy: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="micro-label print-muted text-muted-foreground">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onCopy}
          className="no-print h-6 text-muted-foreground"
          aria-label={`${copyLabel}: ${label}`}
        >
          {copied ? <Check className="text-success" /> : <Copy />}
          {copied ? copiedLabel : copyLabel}
        </Button>
      </div>
      <code className="financial-number mt-1 block break-all text-[11px] leading-relaxed text-foreground/90">
        {value}
      </code>
    </div>
  );
}
