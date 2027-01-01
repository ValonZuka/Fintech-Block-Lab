import { useState, type RefObject } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Download,
  FileJson,
  Loader2,
  Printer,
  ShieldCheck,
} from "lucide-react";

import { AuditReceipt } from "@/components/lab/AuditReceipt";
import { LabPageHeader } from "@/components/lab/LabPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KYC_ENTITIES, translate, type Language, type RecipientKey } from "@/lib/lab-data";
import {
  computeTravelRuleHash,
  createJournal,
  createSimulatedAuditEntry,
  evaluateAml,
  exportAuditCsv,
  exportAuditJson,
  journalIsBalanced,
  type AuditEntry,
} from "@/lib/lab-logic";
import { executeLivePayment, type WalletConnection } from "@/lib/web3";
import { cn } from "@/lib/utils";

export function EuroBridgeLab({
  language,
  entries,
  onEntry,
  walletAddress,
  connectionRef,
}: {
  language: Language;
  entries: AuditEntry[];
  onEntry: (entry: AuditEntry) => void;
  walletAddress: string;
  connectionRef: RefObject<WalletConnection | null>;
}) {
  const t = (key: string) => translate(language, key);
  const [sender, setSender] = useState("AQUILYNX L.L.C., NUI: 811234567, Prishtinë");
  const [invoiceId, setInvoiceId] = useState("INV-2026-089");
  const [recipientKey, setRecipientKey] = useState<RecipientKey>("verified_de");
  const [recipientAddress, setRecipientAddress] = useState(KYC_ENTITIES.verified_de.address);
  const [amount, setAmount] = useState("2500");
  const [contractAddress, setContractAddress] = useState("");
  const [ethValue, setEthValue] = useState("0.000001");
  const [mode, setMode] = useState<"simulation" | "sepolia">("simulation");
  const [structuring, setStructuring] = useState(false);
  const [sarReference, setSarReference] = useState("");
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const entity = KYC_ENTITIES[recipientKey];
  const amountNumber = Number.parseFloat(amount) || 0;
  const aml = evaluateAml(entity.status, amountNumber, structuring);
  const latestEntry = entries[0];

  function changeRecipient(value: string) {
    if (!Object.hasOwn(KYC_ENTITIES, value)) return;
    const key = value as RecipientKey;
    setRecipientKey(key);
    setRecipientAddress(KYC_ENTITIES[key].address);
    setStructuring(false);
    setSarReference("");
  }

  function simulateSmurfing() {
    setAmount("9900");
    setStructuring(true);
    setSarReference(`SAR-INV-${Date.now()}`);
    setNotice("");
    setError("");
  }

  async function executePayment() {
    setNotice("");
    setError("");
    if (aml.kind === "block") return;
    const connection = connectionRef.current;
    if (mode === "sepolia" && (!connection || !walletAddress || !contractAddress.trim())) {
      setError(t("eb_live_required"));
      return;
    }

    setProcessing(true);
    try {
      const timestamp = new Date().toISOString();
      const travelHash = await computeTravelRuleHash({
        originator: { name: sender, nui: "811234567", jurisdiction: "XK" },
        beneficiary: { name: entity.name, vat: entity.vat },
        invoiceId,
        amountEUR: amountNumber,
        timestamp,
      });

      if (mode === "simulation") {
        const entry = createSimulatedAuditEntry({
          sender,
          invoiceId,
          recipientKey,
          recipientAddress,
          amount: amountNumber,
          travelHash,
          timestamp,
        });
        onEntry(entry);
        setNotice(t("eb_sim_success"));
      } else {
        if (!connection) throw new Error("Wallet unavailable");
        const proof = await executeLivePayment({
          connection,
          contractAddress: contractAddress.trim(),
          recipientAddress,
          travelHash,
          invoiceId,
          ethValue,
        });
        const entry: AuditEntry = {
          id: Date.now(),
          ...proof,
          invoiceId,
          sender,
          recipient: entity.name,
          recipientAddress,
          amount: amountNumber,
          travelHash,
          timestamp,
          edd: amountNumber >= 10000 ? "EDD" : "Normal",
          journal: createJournal(amountNumber),
          mode: "sepolia",
        };
        onEntry(entry);
        setNotice(t("eb_live_success"));
      }
    } catch {
      setError(t("eb_live_error"));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="lab-enter space-y-6">
      <LabPageHeader
        language={language}
        eyebrow={t("eb_section")}
        title="eb_title"
        subtitle="eb_subtitle"
        badges={[
          "badge_mica",
          "badge_tfr",
          "badge_cbk",
          "badge_ifrs",
          "badge_solidity",
          "badge_ethers",
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          className="space-y-5 rounded-xl border bg-card p-5 md:p-6 xl:col-span-7"
          onSubmit={(event) => {
            event.preventDefault();
            void executePayment();
          }}
        >
          <div className="flex items-start justify-between gap-4 border-b pb-4">
            <div>
              <h2 className="text-base font-semibold">{t("eb_kyc_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("eb_kyc_desc")}</p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider",
                entity.status === "verified"
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-destructive/30 bg-destructive/10 text-destructive",
              )}
            >
              {entity.status === "verified" ? t("eb_verified") : t("eb_unverified")}
            </span>
          </div>

          <div>
            <Label className="micro-label text-muted-foreground">{t("eb_mode")}</Label>
            <div className="mt-2 grid grid-cols-2 rounded-md border bg-elevated p-1">
              {(["simulation", "sepolia"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={mode === item}
                  onClick={() => {
                    setMode(item);
                    setError("");
                  }}
                  className={cn(
                    "rounded px-3 py-2 text-xs font-medium",
                    mode === item
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item === "simulation" ? t("eb_mode_sim") : t("eb_mode_live")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t("eb_originator")} htmlFor="senderName">
              <Input
                id="senderName"
                value={sender}
                onChange={(event) => setSender(event.target.value)}
                className="h-10 bg-elevated font-mono text-xs"
              />
            </Field>
            <Field label={t("eb_invoice")} htmlFor="invoiceId">
              <Input
                id="invoiceId"
                value={invoiceId}
                onChange={(event) => setInvoiceId(event.target.value)}
                className="h-10 bg-elevated font-mono text-xs"
                required
              />
            </Field>
          </div>

          <Field label={t("eb_beneficiary")} htmlFor="recipientSelect">
            <Select value={recipientKey} onValueChange={changeRecipient}>
              <SelectTrigger id="recipientSelect" className="h-10 bg-elevated text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(KYC_ENTITIES) as RecipientKey[]).map((key) => {
                  const item = KYC_ENTITIES[key];
                  return (
                    <SelectItem key={key} value={key} className="text-xs">
                      {item.name} ({item.country} · {item.vat} ·{" "}
                      {item.status === "verified" ? t("eb_verified") : t("eb_unverified")})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <Field label={t("eb_wallet_label")} htmlFor="recipientAddress">
                <Input
                  id="recipientAddress"
                  value={recipientAddress}
                  onChange={(event) => setRecipientAddress(event.target.value)}
                  className="h-10 bg-elevated font-mono text-[11px]"
                  required
                />
              </Field>
            </div>
            <Field label={t("eb_amount_label")} htmlFor="amountEur">
              <Input
                id="amountEur"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setStructuring(false);
                  setSarReference("");
                }}
                className="financial-number h-10 bg-elevated font-semibold"
                required
              />
            </Field>
          </div>

          <ComplianceAlert
            kind={aml.kind}
            reason={aml.reason}
            language={language}
            sarReference={sarReference}
          />

          <Field label={t("eb_contract_label")} htmlFor="contractAddress">
            <Input
              id="contractAddress"
              value={contractAddress}
              onChange={(event) => setContractAddress(event.target.value)}
              placeholder={t("eb_contract_placeholder")}
              autoComplete="off"
              className="h-10 bg-elevated font-mono text-xs"
            />
          </Field>

          {mode === "sepolia" ? (
            <Field label={t("eb_eth_value")} htmlFor="ethValue" hint={t("eb_eth_value_hint")}>
              <Input
                id="ethValue"
                type="number"
                min="0.000000000000000001"
                step="0.000001"
                value={ethValue}
                onChange={(event) => setEthValue(event.target.value)}
                className="financial-number h-10 bg-elevated"
                required
              />
            </Field>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              {error}
            </div>
          ) : null}
          {notice ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 p-3 text-xs text-success"
            >
              <CheckCircle2 className="h-4 w-4" />
              {notice}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row">
            <Button
              type="submit"
              disabled={processing || aml.kind === "block"}
              className="h-10 flex-1 rounded-md text-xs"
            >
              {processing ? <Loader2 className="animate-spin" /> : <ArrowRight />}
              {processing
                ? t("eb_processing")
                : mode === "sepolia"
                  ? t("eb_execute_live")
                  : t("eb_simulate")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={simulateSmurfing}
              className="h-10 rounded-md border-destructive/30 text-xs text-destructive hover:bg-destructive/10"
            >
              <Ban />
              {t("eb_smurfing")}
            </Button>
          </div>
        </form>

        <section className="space-y-5 rounded-xl border bg-card p-5 md:p-6 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <h2 className="text-base font-semibold">{t("eb_ifrs_title")}</h2>
            <div className="no-print flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={entries.length === 0}
                onClick={() => exportAuditCsv(entries)}
                className="h-8 px-2.5 text-[11px]"
              >
                <Download />
                {t("eb_export_csv")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={entries.length === 0}
                onClick={() => exportAuditJson(entries)}
                className="h-8 px-2.5 text-[11px]"
              >
                <FileJson />
                {t("eb_export_json")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!latestEntry}
                onClick={() => window.print()}
                className="h-8 px-2.5 text-[11px]"
              >
                <Printer />
                {t("eb_print")}
              </Button>
            </div>
          </div>

          {!latestEntry ? (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed px-6 text-center">
              <ShieldCheck className="h-7 w-7 text-muted-foreground" />
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
                {t("eb_empty_state")}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-lg border bg-elevated/60">
                <div className="border-b px-4 py-3">
                  <h3 className="micro-label text-success">{t("eb_journal_title")}</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="micro-label px-3 py-2">{t("eb_account")}</th>
                        <th className="micro-label px-3 py-2">{t("eb_account_name")}</th>
                        <th className="micro-label px-3 py-2 text-right">{t("eb_debit")}</th>
                        <th className="micro-label px-3 py-2 text-right">{t("eb_credit")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {latestEntry.journal.map((line) => (
                        <tr key={line.account} className="border-b last:border-0">
                          <td className="financial-number px-3 py-2.5 text-primary">
                            {line.account}
                          </td>
                          <td className="px-3 py-2.5 text-muted-foreground">{line.name}</td>
                          <td className="financial-number px-3 py-2.5 text-right">{line.debit}</td>
                          <td className="financial-number px-3 py-2.5 text-right">{line.credit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {journalIsBalanced(latestEntry.journal) ? (
                  <div className="flex items-center gap-2 border-t bg-success/5 px-4 py-2.5 text-[11px] text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("eb_balance_ok")}
                  </div>
                ) : null}
              </div>

              <AuditReceipt entry={latestEntry} language={language} />
            </div>
          )}
        </section>
      </div>

      {entries.length > 0 ? (
        <section className="rounded-xl border bg-card p-5 md:p-6">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-semibold">{t("eb_audit_log_title")}</h2>
            <span className="financial-number text-xs text-muted-foreground">{entries.length}</span>
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {entries.map((entry) => (
              <div key={entry.id} className="rounded-lg border bg-elevated/50 p-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{entry.invoiceId}</span>
                  <span className="financial-number text-primary">€{entry.amount.toFixed(2)}</span>
                </div>
                <div className="mt-1 text-muted-foreground">{entry.recipient}</div>
                <code className="financial-number mt-2 block truncate text-[10px] text-muted-foreground">
                  {entry.txHash}
                </code>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor} className="micro-label text-muted-foreground">
        {label}
      </Label>
      <div className="mt-2">{children}</div>
      {hint ? <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ComplianceAlert({
  kind,
  reason,
  language,
  sarReference,
}: {
  kind: "clear" | "edd" | "block";
  reason: "none" | "unverified" | "structuring";
  language: Language;
  sarReference: string;
}) {
  const t = (key: string) => translate(language, key);
  if (kind === "clear") {
    return (
      <div className="flex items-center gap-2 rounded-md border border-success/20 bg-success/5 p-3 text-xs text-success">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        {t("eb_clear")}
      </div>
    );
  }

  const isEdd = kind === "edd";
  const title = isEdd
    ? t("edd_title")
    : reason === "structuring"
      ? t("aml_smurf_title")
      : t("aml_block_title");
  const body = isEdd
    ? t("eb_edd")
    : reason === "structuring"
      ? t("aml_smurf_body")
      : t("aml_block_body");

  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-md border p-3 text-xs",
        isEdd
          ? "border-warning/30 bg-warning/10 text-warning"
          : "border-destructive/30 bg-destructive/10 text-destructive",
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <strong className="font-semibold">{title}</strong>
        <p className="mt-1 leading-relaxed">{body}</p>
        {reason === "structuring" && sarReference ? (
          <code className="financial-number mt-2 block text-[11px]">
            {t("aml_smurf_sar")} {sarReference}
          </code>
        ) : null}
      </div>
    </div>
  );
}
