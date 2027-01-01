import { KYC_ENTITIES, type RecipientKey } from "@/lib/lab-data";

export type JournalLine = {
  account: string;
  name: string;
  debit: string;
  credit: string;
};

export type AuditEntry = {
  id: number;
  txHash: string;
  block: number;
  gas: string;
  invoiceId: string;
  sender: string;
  recipient: string;
  recipientAddress: string;
  amount: number;
  travelHash: string;
  timestamp: string;
  edd: "EDD" | "Normal";
  journal: JournalLine[];
  mode: "simulation" | "sepolia";
};

export type AmlEvaluation = {
  kind: "clear" | "edd" | "block";
  reason: "none" | "unverified" | "structuring";
};

export function evaluateAml(
  recipientStatus: "verified" | "unverified",
  amount: number,
  structuring = false,
): AmlEvaluation {
  if (structuring) return { kind: "block", reason: "structuring" };
  if (recipientStatus === "unverified") return { kind: "block", reason: "unverified" };
  if (amount >= 10000) return { kind: "edd", reason: "none" };
  return { kind: "clear", reason: "none" };
}

const toCents = (value: number) => Math.round(value * 100);
const fromCents = (cents: number) => (cents / 100).toFixed(2);

/**
 * Simplified lab journal (not an IFRS-compliant treatment): paying a supplier in stablecoin
 * debits Accounts Payable and credits the digital-asset account. Network fees, when known,
 * are a separate expense paid from the same account.
 */
export function createJournal(amount: number, gasFeeEur = 0): JournalLine[] {
  const payment = toCents(amount);
  const fee = toCents(gasFeeEur);
  const asset = "Digital Assets / Stablecoins EURC";
  const lines: JournalLine[] = [
    { account: "4010", name: "Accounts Payable", debit: fromCents(payment), credit: "0.00" },
    { account: "1050", name: asset, debit: "0.00", credit: fromCents(payment) },
  ];
  if (fee > 0) {
    lines.push(
      { account: "6270", name: "Network / Gas Fees", debit: fromCents(fee), credit: "0.00" },
      { account: "1050", name: asset, debit: "0.00", credit: fromCents(fee) },
    );
  }
  return lines;
}

export function journalIsBalanced(journal: JournalLine[]): boolean {
  // Compare in cents: floating-point sums can differ by tiny amounts.
  const totalDebit = journal.reduce((sum, line) => sum + toCents(Number.parseFloat(line.debit)), 0);
  const totalCredit = journal.reduce(
    (sum, line) => sum + toCents(Number.parseFloat(line.credit)),
    0,
  );
  return totalDebit === totalCredit;
}

export type SwapResult = {
  outputEth: number;
  priceImpact: number;
  feeAmount: number;
  newEthReserve: number;
  newEurcReserve: number;
};

export function calculateSwap(eth: number, eurc: number, inputAmount: number): SwapResult {
  const fee = 0.003;
  const inputAfterFee = inputAmount * (1 - fee);
  const k = eth * eurc;
  const newEurcReserve = eurc + inputAfterFee;
  const newEthReserve = k / newEurcReserve;
  const outputEth = eth - newEthReserve;
  const priceImpact = Math.abs((outputEth / inputAmount / (eth / eurc) - 1) * 100);

  return {
    outputEth,
    priceImpact,
    feeAmount: inputAmount * fee,
    newEthReserve,
    newEurcReserve,
  };
}

export type HealthStatus = "safe" | "warning" | "liquidation";

export function calculateHealthFactor(collateral: number, ltv: number, borrowed: number) {
  const maxBorrow = collateral * (ltv / 100);
  const value = borrowed > 0 ? maxBorrow / borrowed : 999;
  const status: HealthStatus = value >= 1.25 ? "safe" : value >= 1 ? "warning" : "liquidation";
  return { value, status };
}

export function stressCollateral(collateral: number, scenario: "2020" | "ust"): number {
  return Number((collateral * (scenario === "2020" ? 0.57 : 0.65)).toFixed(2));
}

export type TravelPayload = {
  originator: { name: string; nui: string; jurisdiction: string };
  beneficiary: { name: string; vat: string };
  invoiceId: string;
  amountEUR: number;
  timestamp: string;
};

export async function computeTravelRuleHash(payload: TravelPayload): Promise<string> {
  const json = JSON.stringify(payload);
  const buffer = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(json));
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function simulateTransactionProof() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const txHash = `0x${Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")}`;
  const blockBytes = globalThis.crypto.getRandomValues(new Uint32Array(1));
  const gasBytes = globalThis.crypto.getRandomValues(new Uint32Array(1));
  const block = 6000000 + ((blockBytes[0] ?? 0) % 9000000);
  const gas = (21000 + ((gasBytes[0] ?? 0) % 50000)).toLocaleString("en-US");
  return { txHash, block, gas };
}

export function createSimulatedAuditEntry(input: {
  sender: string;
  invoiceId: string;
  recipientKey: RecipientKey;
  recipientAddress: string;
  amount: number;
  travelHash: string;
  timestamp: string;
}): AuditEntry {
  const recipient = KYC_ENTITIES[input.recipientKey];
  const proof = simulateTransactionProof();
  return {
    id: Date.now(),
    ...proof,
    invoiceId: input.invoiceId,
    sender: input.sender,
    recipient: recipient.name,
    recipientAddress: input.recipientAddress,
    amount: input.amount,
    travelHash: input.travelHash,
    timestamp: input.timestamp,
    edd: input.amount >= 10000 ? "EDD" : "Normal",
    journal: createJournal(input.amount),
    mode: "simulation",
  };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function csvCell(value: string | number): string {
  let text = String(value);
  // Spreadsheet formula injection: a cell starting with = + - @ would run as a formula in Excel.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportAuditCsv(entries: AuditEntry[]) {
  const rows = entries.map((entry) => ({
    id: entry.id,
    invoice_id: entry.invoiceId,
    sender: entry.sender,
    recipient: entry.recipient,
    recipient_address: entry.recipientAddress,
    amount_eur: entry.amount,
    tx_hash: entry.txHash,
    travel_rule_hash: entry.travelHash,
    block: entry.block,
    timestamp: entry.timestamp,
    edd: entry.edd,
    mode: entry.mode,
  }));
  const firstRow = rows[0];
  if (!firstRow) return;
  const headers = Object.keys(firstRow) as (keyof typeof firstRow)[];
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")),
  ].join("\n");
  downloadBlob(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    "AQUILYNX_Audit_Ledger_DEMO.csv",
  );
}

export function exportAuditJson(entries: AuditEntry[]) {
  if (entries.length === 0) return;
  downloadBlob(
    new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" }),
    "AQUILYNX_Audit_Export_DEMO.json",
  );
}
