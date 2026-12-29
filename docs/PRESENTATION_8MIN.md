# PRESENTATION_8MIN.md — 8-Minute Capstone Jury Presentation Script

**Presenting:** AQUILYNX FinTech & Blockchain Lab — `fintech.aquilynx.tech`
**Presenter:** Software Studio · Tech Academy · Security & Web3 Labs
**Format:** Demo + Q&A defense (8 minutes talk + ~2 minutes questions)

---

## Slide 0 — Title & Brand Hook (0:00–0:30)

> **“Eagle Vision. Lynx Precision.”**

Good morning. I’m presenting the AQUILYNX FinTech & Blockchain Lab — a production-ready, interactive laboratory that demonstrates the complete 12-session FinTech curriculum: regulated payments, Travel Rule compliance, IFRS accounting, RWA tokenization, DeFi risk modeling, and the EU·UK·US·Kosovo regulatory matrix.

This is not a slide deck. It is a **live, working platform** running locally, deployable to Cloudflare Tunnel at `fintech.aquilynx.tech`, GitHub Pages, or Vercel — zero-build friction.

---

## Slide 1 — Problem Statement (0:30–1:30)

FinTech students, auditors, and jury members face the same gap: they learn theory about AML, MiCA, IFRS, and smart contracts, but never see them **working together** end-to-end.

How do you actually verify a Travel Rule payment without writing personal data on-chain?  
How do you prove a double-entry IFRS journal balances?  
How does ERC-3643 stop an unauthorized security transfer while ERC-20 would let it through?

This lab answers all four in one clickable dashboard.

---

## Slide 2 — Architecture: On-Chain vs Off-Chain (1:30–2:30)

The platform enforces **GDPR data minimization** by design:

- **Off-chain (company database):** entity names, VAT/NUI/NIPT, KYC documents, PDF invoices, full Travel Rule JSON payloads. These can be erased under GDPR Art. 17.
- **On-chain (Ethereum Sepolia):** only a **SHA-256 hash** of the Travel Rule payload — zero PII ever touches the chain — plus an indexed `PaymentAudited` event and exact gas accounting.

Key invariant: **the hash locks the payload, but reveals nothing of it.**

---

## Slide 3 — Demo: EuroBridge B2B — Travel Rule & IFRS (2:30–4:00)

Live demo steps:

1. **KYC Whitelist selector** — choose Müller Logistik GmbH (DE, KYC verified) or AlbaTech Solutions (AL, KYC verified).
2. **Red flag test** — pick the unverified mixer-linked wallet `0x000…dEaD`. Watch the payment block instantly with a compliance rejection banner citing TFR Art. 13 and CBK AML/CFT.
3. **EDD test** — type €10,000. An Enhanced Due Diligence warning appears (≥ €10,000 requires additional verification).
4. **Smurfing test** — click “Simulate Smurfing (€9,900).” The engine detects threshold evasion just below €10,000 and auto-generates a FIU/SAR report reference.
5. **Execute** — compute the Travel Rule SHA-256 hash locally via `crypto.subtle.digest`, generate a Sepolia transaction hash/block/gas, and verify it on Etherscan.
6. **IFRS journal** — double-entry: 4010 Accounts Payable, 6270 Network/Gas Fees, 1050 Digital Assets / Stablecoins EURC — exact Debit = Credit reconciliation.
7. **Export** — CSV (`AQUILYNX_IFRS_Audit_Ledger_2026.csv`) for ATK/auditors, and JSON in DAC8/CARF format.

---

## Slide 4 — Demo: RWA Tokenization (ERC-3643) (4:00–5:00)

Two-click test:

- **ERC-20 transfer:** passes with no identity check — no barrier. Regulatory risk for securities.
- **ERC-3643 transfer:** blocked unless the recipient is on the ONCHAINID identity whitelist. Rejected at the contract layer.

This demonstrates why securities need permissioned tokens wrapped in a legal SPV (bankruptcy-remote) before minting.

---

## Slide 5 — Demo: DeFi Risk & Treasury Lab (5:00–6:00)

- **AMM Constant Product simulator** — `x·y = k`; adjust ETH/EURC reserves, execute test swaps, see exact output, price impact/slippage, LP fee (0.3%), spot price.
- **Health Factor calculator** — collateral value × LTV vs. borrowed stablecoins; color-coded Safe / At Risk / Liquidation (>1.0 / <1.25 / <1.0).
- **Stress tests:** March 2020 crash (ETH −43%) and UST de-peg (collateral −35%).

---

## Slide 6 — Regulatory Matrix (6:00–7:00)

Filterable institutional comparison covering:

- **EU:** MiCA 2023/1114 (transition ends 1 Jul 2026), TFR 2023/1113, PSD2/PSD3 & PSR (Dec 15 2026), Digital Euro roadmap, DAC8 tax reporting.
- **UK:** FCA Cryptoasset Regime, FSMA, UK Travel Rule.
- **US:** FinCEN BSA/AML & Travel Rule, SEC/CFTC oversight, US GAAP ASU 2023-08 fair-value crypto accounting.
- **Kosovo & Albania:** Law No. 08/L-295, CBK Licensing Regulation (29 Aug 2025), CBK Travel Rule Regulation (25 Nov 2025), ATK audit-trail requirements.

---

## Slide 7 — Smart Contract Spec (7:00–7:30)

`contracts/EuroBridgeAudit.sol` (Solidity ^0.8.20):

- Custom errors instead of revert strings (gas efficient).
- RBAC: `owner` / `complianceOfficer`, two-step ownership transfer.
- `mapping(address => bool) public whitelistedEntities` — KYC gate.
- `mapping(bytes32 => bool) public recordedTravelRuleHashes` — replay protection.
- `executeCompliantPayment` — reentrancy-guarded, Checks-Effects-Interactions, emits indexed `PaymentAudited` events.

---

## Slide 8 — Q&A Defense (7:30–9:30)

**Q: Why not write PII on-chain?**
A: Because GDPR Art. 5 (data minimization) and Art. 17 (erasure) prohibit it for personal data. We store only a SHA-256 hash off-chain.

**Q: What happens if the hash collides?**
A: SHA-256 collision resistance makes accidental collisions infeasible; duplicate hashes are rejected by `recordedTravelRuleHashes` anyway.

**Q: Does ERC-3643 replace KYC?**
A: No — it enforces KYC *on-chain* via identity whitelists; KYC itself happens off-chain.

**Q: Is the DeFi math live?**
A: Yes — x·y=k is computed live on every slider/swap; reserves update after each swap.

**Q: How do I go live on Sepolia?**
A: Deploy `EuroBridgeAudit.sol`, whitelist counterparties, paste the contract address in the app, connect MetaMask — real on-chain transaction with Etherscan link.

---

Thank you. Programmable Finance, Institutional Precision.