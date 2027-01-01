import { useState } from "react";
import { Activity, ArrowRightLeft, RotateCcw, TrendingDown } from "lucide-react";

import { LabPageHeader } from "@/components/lab/LabPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { translate, type Language } from "@/lib/lab-data";
import {
  calculateHealthFactor,
  calculateSwap,
  stressCollateral,
  type HealthStatus,
  type SwapResult,
} from "@/lib/lab-logic";
import { cn } from "@/lib/utils";

export function DefiLab({ language }: { language: Language }) {
  const t = (key: string) => translate(language, key);
  const [ethReserve, setEthReserve] = useState("1000");
  const [eurcReserve, setEurcReserve] = useState("2000000");
  const [swapIn, setSwapIn] = useState("1000");
  const [swapResult, setSwapResult] = useState<SwapResult | null>(null);
  const [collateral, setCollateral] = useState("100");
  const [ltv, setLtv] = useState("75");
  const [borrowed, setBorrowed] = useState("60");

  const eth = Number.parseFloat(ethReserve) || 0;
  const eurc = Number.parseFloat(eurcReserve) || 0;
  const spot = eth > 0 ? eurc / eth : 0;
  const k = eth * eurc;
  const health = calculateHealthFactor(
    Number.parseFloat(collateral) || 0,
    Number.parseFloat(ltv) || 0,
    Number.parseFloat(borrowed) || 0,
  );

  function runSwap() {
    const inputAmount = Number.parseFloat(swapIn) || 0;
    if (!eth || !eurc || !inputAmount) return;
    const result = calculateSwap(eth, eurc, inputAmount);
    setSwapResult(result);
    setEthReserve(result.newEthReserve.toFixed(4));
    setEurcReserve(result.newEurcReserve.toFixed(0));
  }

  function applyStress(scenario: "2020" | "ust") {
    setCollateral(String(stressCollateral(Number.parseFloat(collateral) || 0, scenario)));
  }

  function reset() {
    setEthReserve("1000");
    setEurcReserve("2000000");
    setSwapIn("1000");
    setSwapResult(null);
    setCollateral("100");
    setLtv("75");
    setBorrowed("60");
  }

  return (
    <div className="lab-enter space-y-6">
      <LabPageHeader
        language={language}
        eyebrow="03 · DEFI / TREASURY"
        title="defi_section"
        subtitle="defi_subtitle"
        badges={["badge_ethers"]}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 md:p-6">
          <div className="flex items-start gap-3 border-b pb-4">
            <div className="rounded-md border bg-elevated p-2 text-primary">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">{t("defi_amm_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("defi_amm_desc")}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <NumberField
              id="ammEth"
              label={t("defi_reserve_eth")}
              value={ethReserve}
              onChange={setEthReserve}
            />
            <NumberField
              id="ammEurc"
              label={t("defi_reserve_eurc")}
              value={eurcReserve}
              onChange={setEurcReserve}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <NumberField
              id="swapIn"
              label={t("defi_swap_in")}
              value={swapIn}
              onChange={setSwapIn}
            />
            <div className="flex items-end">
              <Button type="button" onClick={runSwap} className="h-10 w-full rounded-md text-xs">
                <ArrowRightLeft />
                {t("defi_swap_btn")}
              </Button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border">
            <Metric label={t("defi_spot_price")} value={spot.toFixed(2)} />
            <Metric
              label={t("defi_new_k")}
              value={k.toLocaleString("en-US", { maximumFractionDigits: 0 })}
            />
            <Metric
              label={t("defi_swap_out")}
              value={swapResult ? swapResult.outputEth.toFixed(6) : "0"}
              accent="success"
            />
            <Metric
              label={t("defi_price_impact")}
              value={swapResult ? `${swapResult.priceImpact.toFixed(2)}%` : "0%"}
              accent="warning"
            />
            <Metric
              label={t("defi_lp_fee")}
              value={swapResult ? swapResult.feeAmount.toFixed(4) : "0"}
            />
          </div>

          <div className="mt-5 rounded-lg border bg-elevated/60 p-4">
            <div className="micro-label text-muted-foreground">{t("defi_pool_ratio")}</div>
            <div className="mt-4 space-y-4">
              <ReserveBar
                label={t("defi_eth_reserve_ratio")}
                percent={Math.min(Math.max((eth / 1000) * 100, 0), 100)}
              />
              <ReserveBar
                label={t("defi_eurc_reserve_ratio")}
                percent={Math.min(Math.max((eurc / 2000000) * 100, 0), 100)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 md:p-6">
          <div className="flex items-start gap-3 border-b pb-4">
            <div className="rounded-md border bg-elevated p-2 text-primary">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">{t("defi_lend_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("defi_lend_desc")}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            <NumberField
              id="hfCollateral"
              label={t("defi_collateral")}
              value={collateral}
              onChange={setCollateral}
            />
            <NumberField id="hfLtv" label={t("defi_ltv")} value={ltv} onChange={setLtv} />
            <NumberField
              id="hfBorrowed"
              label={t("defi_borrowed")}
              value={borrowed}
              onChange={setBorrowed}
            />
          </div>

          <HealthGauge language={language} value={health.value} status={health.status} />

          <div className="mt-5 border-t pt-4">
            <div className="micro-label text-muted-foreground">{t("defi_stress_title")}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyStress("2020")}
                className="h-8 text-[11px]"
              >
                <TrendingDown />
                {t("defi_stress_2020")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyStress("ust")}
                className="h-8 text-[11px]"
              >
                <TrendingDown />
                {t("defi_stress_ust")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={reset}
                className="h-8 text-[11px]"
              >
                <RotateCcw />
                {t("defi_stress_reset")}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id} className="micro-label text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="financial-number mt-2 h-10 bg-elevated"
      />
    </div>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "success" | "warning";
}) {
  return (
    <div className="bg-elevated/70 p-3">
      <div className="text-[10px] leading-relaxed text-muted-foreground">{label}</div>
      <div
        className={cn(
          "financial-number mt-1 text-sm",
          accent === "success"
            ? "text-success"
            : accent === "warning"
              ? "text-warning"
              : "text-primary",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function ReserveBar({ label, percent }: { label: string; percent: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="financial-number text-foreground">{percent.toFixed(1)}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function HealthGauge({
  language,
  value,
  status,
}: {
  language: Language;
  value: number;
  status: HealthStatus;
}) {
  const t = (key: string) => translate(language, key);
  const percent = Math.min(Math.max((value / 2) * 100, 0), 100);
  const statusLabel =
    status === "safe"
      ? t("defi_hf_safe")
      : status === "warning"
        ? t("defi_hf_warn")
        : t("defi_hf_liq");
  const statusColor =
    status === "safe" ? "text-success" : status === "warning" ? "text-warning" : "text-destructive";
  const barColor =
    status === "safe" ? "bg-success" : status === "warning" ? "bg-warning" : "bg-destructive";

  return (
    <div className="mt-5 rounded-lg border bg-elevated/60 p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="micro-label text-muted-foreground">{t("defi_hf")}</div>
          <div className={cn("financial-number mt-1 text-3xl font-semibold", statusColor)}>
            {value.toFixed(2)}
          </div>
        </div>
        <span
          className={cn(
            "rounded-full border bg-card px-2.5 py-1 text-[10px] font-semibold",
            statusColor,
          )}
        >
          {statusLabel}
        </span>
      </div>
      <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", barColor)} style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
        <span>0.0</span>
        <span>1.0</span>
        <span>2.0</span>
      </div>
      <p className="mt-3 text-[10px] text-muted-foreground">{t("defi_scale")}</p>
    </div>
  );
}
