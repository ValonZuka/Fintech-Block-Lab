// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  calculateHealthFactor,
  calculateSwap,
  computeTravelRuleHash,
  createJournal,
  csvCell,
  evaluateAml,
  journalIsBalanced,
  stressCollateral,
  type TravelPayload,
} from "@/lib/lab-logic";

describe("AMM swap (x * y = k)", () => {
  it("keeps the constant product and charges a 0.3% fee", () => {
    const swap = calculateSwap(100, 200_000, 20_000);
    expect(swap.newEthReserve * swap.newEurcReserve).toBeCloseTo(100 * 200_000, 0);
    expect(swap.outputEth).toBeCloseTo(9.066, 3);
    expect(swap.feeAmount).toBeCloseTo(60, 6);
    expect(swap.priceImpact).toBeGreaterThan(0);
  });
});

describe("health factor", () => {
  it("classifies safe, warning and liquidation", () => {
    expect(calculateHealthFactor(20_000, 80, 10_000)).toEqual({ value: 1.6, status: "safe" });
    expect(calculateHealthFactor(12_500, 80, 10_000)).toEqual({ value: 1, status: "warning" });
    expect(calculateHealthFactor(12_000, 80, 10_000).status).toBe("liquidation");
    expect(calculateHealthFactor(10_000, 80, 0)).toEqual({ value: 999, status: "safe" });
  });
  it("applies the stress scenarios", () => {
    expect(stressCollateral(1000, "2020")).toBe(570);
    expect(stressCollateral(1000, "ust")).toBe(650);
  });
});

describe("AML rules (simplified lab rules)", () => {
  it("clears, escalates or blocks", () => {
    expect(evaluateAml("verified", 5_000).kind).toBe("clear");
    expect(evaluateAml("verified", 10_000).kind).toBe("edd");
    expect(evaluateAml("unverified", 100)).toEqual({ kind: "block", reason: "unverified" });
    expect(evaluateAml("verified", 9_900, true)).toEqual({ kind: "block", reason: "structuring" });
  });
});

describe("journal entry", () => {
  it("debits Accounts Payable and credits the digital asset account", () => {
    const journal = createJournal(1_000);
    expect(journal).toHaveLength(2);
    expect(journal[0]).toMatchObject({ account: "4010", debit: "1000.00", credit: "0.00" });
    expect(journal[1]).toMatchObject({ account: "1050", debit: "0.00", credit: "1000.00" });
    expect(journalIsBalanced(journal)).toBe(true);
  });
  it("adds a separate gas fee expense and stays balanced", () => {
    const journal = createJournal(1_000, 1.5);
    expect(journal).toHaveLength(4);
    expect(journal[2]).toMatchObject({ account: "6270", debit: "1.50" });
    expect(journalIsBalanced(journal)).toBe(true);
  });
  it("does not fail on floating point amounts and detects imbalance", () => {
    expect(journalIsBalanced(createJournal(0.1 + 0.2))).toBe(true);
    const broken = createJournal(100);
    broken[1] = { ...broken[1]!, credit: "99.00" };
    expect(journalIsBalanced(broken)).toBe(false);
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas and escapes quotes", () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell("+1")).toBe('"\'+1"');
    expect(csvCell("INV-2026-001")).toBe('"INV-2026-001"');
    expect(csvCell(1234.5)).toBe('"1234.5"');
  });
});

describe("Travel Rule hash", () => {
  const payload: TravelPayload = {
    originator: { name: "AQUILYNX", nui: "123", jurisdiction: "XK" },
    beneficiary: { name: "Supplier", vat: "456" },
    invoiceId: "INV-1",
    amountEUR: 1_000,
    timestamp: "2026-12-28T10:00:00.000Z",
  };
  it("is deterministic, 64 hex characters and sensitive to any field", async () => {
    const a = await computeTravelRuleHash(payload);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await computeTravelRuleHash({ ...payload })).toBe(a);
    expect(await computeTravelRuleHash({ ...payload, amountEUR: 1_001 })).not.toBe(a);
  });
});
