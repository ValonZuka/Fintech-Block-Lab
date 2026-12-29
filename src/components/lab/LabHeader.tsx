import { Wallet, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { translate, type Language, type TabId } from "@/lib/lab-data";
import { cn } from "@/lib/utils";

const TABS: { id: TabId; number: string; labelKey: string }[] = [
  { id: "eurobridge", number: "01", labelKey: "nav_eurobridge" },
  { id: "rwa", number: "02", labelKey: "nav_rwa" },
  { id: "defi", number: "03", labelKey: "nav_defi" },
  { id: "regmatrix", number: "04", labelKey: "nav_regmatrix" },
];

type LabHeaderProps = {
  language: Language;
  onLanguageChange: (language: Language) => void;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  walletAddress: string;
  connecting: boolean;
  walletError: string;
  onConnect: () => void;
};

export function LabHeader({
  language,
  onLanguageChange,
  activeTab,
  onTabChange,
  walletAddress,
  connecting,
  walletError,
  onConnect,
}: LabHeaderProps) {
  const t = (key: string) => translate(language, key);
  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
    : "";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-xl no-print">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/public/favicon.png"
            alt="AQUILYNX"
            width={40}
            height={40}
            fetchPriority="high"
            className="h-10 w-10 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <div className="micro-label text-primary">{t("brand_wordmark")}</div>
            <div className="hidden truncate text-[11px] text-muted-foreground md:block">
              Programmable Finance, Institutional Precision
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1 text-[11px] text-muted-foreground sm:flex">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                walletAddress ? "bg-success" : "bg-primary",
              )}
            />
            {walletAddress ? t("wallet_live") : t("wallet_sim")}
          </div>

          <div className="flex rounded-md border bg-card p-0.5" aria-label="Language">
            {(["sq", "en"] as Language[]).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={language === item}
                onClick={() => onLanguageChange(item)}
                className={cn(
                  "rounded px-2 py-1 text-[11px] font-semibold uppercase",
                  language === item
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant={walletAddress ? "outline" : "default"}
            onClick={onConnect}
            disabled={connecting}
            className="h-8 rounded-md px-3 text-xs"
          >
            {connecting ? <Loader2 className="animate-spin" /> : <Wallet />}
            <span className="hidden sm:inline">
              {connecting
                ? t("wallet_connecting")
                : walletAddress
                  ? shortAddress
                  : t("wallet_connect")}
            </span>
            <span className="sm:hidden">{walletAddress ? shortAddress : t("wallet_connect")}</span>
          </Button>
        </div>
      </div>

      <nav className="border-t bg-card/60" aria-label="FinTech labs">
        <div
          className="mx-auto flex max-w-[1440px] items-stretch gap-1 overflow-x-auto px-2 md:px-6"
          role="tablist"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "relative flex min-w-max items-center gap-2 border-b-2 px-3 py-3 text-xs font-medium",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                  activeTab === tab.id ? "border-primary/40 text-primary" : "text-muted-foreground",
                )}
              >
                {tab.number}
              </span>
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </nav>

      {walletError ? (
        <div className="border-t bg-destructive/10 px-4 py-2 text-center text-xs text-destructive">
          {walletError}
        </div>
      ) : null}
    </header>
  );
}
