import { useState } from "react";
import { ArrowRight, Ban, CheckCircle2, Layers3, ShieldCheck } from "lucide-react";

import { LabPageHeader } from "@/components/lab/LabPageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RWA_ASSETS, translate, type Language } from "@/lib/lab-data";
import { cn } from "@/lib/utils";

type TransferScenario = "erc20" | "blocked" | "allowed";

export function RwaLab({ language }: { language: Language }) {
  const t = (key: string) => translate(language, key);
  const [asset, setAsset] = useState<string>(RWA_ASSETS[0]?.id ?? "real-estate");
  const [scenario, setScenario] = useState<TransferScenario | "">("");

  const steps = [
    { key: "rwa_step1", icon: Layers3 },
    { key: "rwa_step2", icon: ShieldCheck },
    { key: "rwa_step3", icon: Layers3 },
    { key: "rwa_step4", icon: CheckCircle2 },
  ];

  return (
    <div className="lab-enter space-y-6">
      <LabPageHeader
        language={language}
        eyebrow="02 · RWA / ERC-3643"
        title="rwa_section"
        subtitle="rwa_subtitle"
        badges={["badge_ifrs", "badge_solidity"]}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 md:p-6">
          <div className="border-b pb-4">
            <h2 className="text-base font-semibold">{t("rwa_asset_title")}</h2>
          </div>
          <div className="mt-5">
            <Label htmlFor="rwaAsset" className="micro-label text-muted-foreground">
              {t("rwa_asset_title")}
            </Label>
            <Select value={asset} onValueChange={setAsset}>
              <SelectTrigger id="rwaAsset" className="mt-2 h-10 bg-elevated text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RWA_ASSETS.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-5 rounded-lg border bg-elevated/60 p-4">
            <h3 className="text-sm font-semibold text-primary">{t("rwa_spv_title")}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {t("rwa_spv_desc")}
            </p>
            <div className="mt-5 space-y-0">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
                    {index < steps.length - 1 ? (
                      <span className="absolute left-[15px] top-8 h-[calc(100%-20px)] w-px bg-border" />
                    ) : null}
                    <div className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-card text-primary">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="pt-1">
                      <div className="financial-number text-[10px] text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <div className="mt-0.5 text-xs font-medium">{t(step.key)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 md:p-6">
          <div className="border-b pb-4">
            <h2 className="text-base font-semibold">{t("rwa_test_title")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("rwa_test_desc")}</p>
          </div>

          <div className="mt-5 grid gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setScenario("erc20")}
              className="h-10 justify-between rounded-md px-3 text-xs"
            >
              {t("rwa_try_erc20")}
              <ArrowRight />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setScenario("blocked")}
              className="h-10 justify-between rounded-md border-destructive/30 px-3 text-xs text-destructive hover:bg-destructive/10"
            >
              {t("rwa_try_erc3643_block")}
              <Ban />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setScenario("allowed")}
              className="h-10 justify-between rounded-md border-success/30 px-3 text-xs text-success hover:bg-success/10"
            >
              {t("rwa_try_erc3643")}
              <CheckCircle2 />
            </Button>
          </div>

          <div className="mt-5">
            <div className="micro-label text-muted-foreground">{t("rwa_result")}</div>
            <div
              className={cn(
                "mt-2 min-h-40 rounded-lg border p-4",
                scenario === "blocked"
                  ? "border-destructive/30 bg-destructive/5"
                  : scenario === "allowed"
                    ? "border-success/30 bg-success/5"
                    : "bg-elevated/60",
              )}
            >
              {!scenario ? (
                <div className="flex min-h-32 items-center justify-center text-center text-xs text-muted-foreground">
                  {t("rwa_result_hint")}
                </div>
              ) : (
                <TransferResult scenario={scenario} language={language} />
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function TransferResult({
  scenario,
  language,
}: {
  scenario: TransferScenario;
  language: Language;
}) {
  const t = (key: string) => translate(language, key);
  const config = {
    erc20: {
      title: t("rwa_erc20_label"),
      body: t("rwa_erc20_pass"),
      icon: ArrowRight,
      className: "text-warning",
    },
    blocked: {
      title: t("rwa_erc3643_blocked_label"),
      body: t("rwa_erc3643_block"),
      icon: Ban,
      className: "text-destructive",
    },
    allowed: {
      title: t("rwa_erc3643_allowed_label"),
      body: t("rwa_try_erc3643_ok"),
      icon: CheckCircle2,
      className: "text-success",
    },
  }[scenario];
  const Icon = config.icon;

  return (
    <div>
      <div className={cn("flex items-center gap-2 text-sm font-semibold", config.className)}>
        <Icon className="h-4 w-4" />
        {config.title}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{config.body}</p>
      <div className="financial-number mt-4 border-t pt-3 text-[10px] text-muted-foreground">
        {scenario === "erc20"
          ? "TRANSFER / NO IDENTITY GATE"
          : scenario === "blocked"
            ? "TRANSFER / REJECTED"
            : "TRANSFER / VERIFIED"}
      </div>
    </div>
  );
}
