import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { DefiLab } from "@/components/lab/DefiLab";
import { EuroBridgeLab } from "@/components/lab/EuroBridgeLab";
import { LabHeader } from "@/components/lab/LabHeader";
import { RegulatoryMatrix } from "@/components/lab/RegulatoryMatrix";
import { RwaLab } from "@/components/lab/RwaLab";
import { translate, type Language, type TabId } from "@/lib/lab-data";
import type { AuditEntry } from "@/lib/lab-logic";
import {
  connectSepoliaWallet,
  WalletUnavailableError,
  type WalletConnection,
} from "@/lib/web3";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AQUILYNX — Institutional FinTech & Blockchain Lab" },
      {
        name: "description",
        content:
          "Interactive bilingual lab covering regulated EU/CBK payments, Travel Rule, IFRS accounting, ERC-3643 RWA tokenization, DeFi AMM & lending, and regulatory comparisons.",
      },
      {
        property: "og:title",
        content: "AQUILYNX — Institutional FinTech & Blockchain Lab",
      },
      {
        property: "og:description",
        content:
          "Interactive bilingual lab covering regulated EU/CBK payments, Travel Rule, IFRS accounting, ERC-3643 RWA tokenization, DeFi AMM & lending, and regulatory comparisons.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [language, setLanguage] = useState<Language>("sq");
  const [activeTab, setActiveTab] = useState<TabId>("eurobridge");
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [regFilter, setRegFilter] = useState("all");
  const [walletAddress, setWalletAddress] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [walletError, setWalletError] = useState("");
  const connectionRef = useRef<WalletConnection | null>(null);

  async function handleConnect() {
    setConnecting(true);
    setWalletError("");
    try {
      const connection = await connectSepoliaWallet();
      connectionRef.current = connection;
      setWalletAddress(connection.address);
    } catch (error) {
      if (error instanceof WalletUnavailableError) {
        setWalletError(translate(language, "wallet_unavailable"));
      } else {
        setWalletError(translate(language, "wallet_failed"));
      }
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <LabHeader
        language={language}
        onLanguageChange={setLanguage}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        walletAddress={walletAddress}
        connecting={connecting}
        walletError={walletError}
        onConnect={handleConnect}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-6">
        {activeTab === "eurobridge" ? (
          <EuroBridgeLab
            language={language}
            entries={entries}
            onEntry={(entry) => setEntries((prev) => [entry, ...prev])}
            walletAddress={walletAddress}
            connectionRef={connectionRef}
          />
        ) : null}

        {activeTab === "rwa" ? <RwaLab language={language} /> : null}

        {activeTab === "defi" ? <DefiLab language={language} /> : null}

        {activeTab === "regmatrix" ? (
          <RegulatoryMatrix
            language={language}
            filter={regFilter}
            onFilterChange={setRegFilter}
          />
        ) : null}
      </main>
    </div>
  );
}
