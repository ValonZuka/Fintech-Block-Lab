# ARCHITECTURE.md — On-Chain vs Off-Chain Regulatory Architecture

**AQUILYNX FinTech & Blockchain Lab** — Session 2, 3, 4 documentation.

## 1. Executive Summary

The platform demonstrates the **separation of duties** required by EU financial services law: customer data and legal paperwork (KYC, invoices, entity registrations) stay **off-chain**, while cryptographic execution and immutability (Travel Rule hash packaging, on-chain settlement) live **on-chain**.

## 2. Off-Chain Layer (GDP-style "Company Database")

| Data | Storage | GDPR relevance |
|---|---|---|
| Entity names, VAT/NUIT, KYC documents | Company database (e.g., private SQL/LDAP) | Personal data processed under **GDPR Art. 6 (legitimate interest / legal obligation)**; subjects can be erased |
| Travel Rule JSON payloads (originator, beneficiary, invoice, amount) | Off-chain store (crypto.subtle.digest → SHA-256 hash) | **Zero PII on-chain**: the hash is written, the payload is not |
| Invoices (PDF), settlement instructions | Off-chain | Right to erasure possible |

Because only a **SHA-256 hash** is published on-chain, the on-chain ledger contains no personal data and cannot be used to reconstruct the off-chain records.

## 3. On-Chain Layer (Ethereum Sepolia — auditability)

- `EuroBridgeAudit.sol` (Solidity ^0.8.20) implements:
  - **RBAC**: `owner`, `complianceOfficer`, two-step ownership transfer, custom errors.
  - **KYC whitelist**: `mapping(address => bool) public whitelistedEntities`.
  - **Travel Rule hash dedup**: `mapping(bytes32 => bool) public recordedTravelRuleHashes` — prevents replay / duplicate invoice settlement.
  - **Reentrancy protection**: `ReentrancyGuard` + Checks-Effects-Interactions pattern.
  - **Audit event**: `PaymentAudited` (indexed sender, recipient, hash, invoiceId, amount) for off-chain indexers.

### 3.1 Contract interface

```solidity
function executeCompliantPayment(
    address payable recipient,
    bytes32 travelRuleHash,
    string calldata invoiceId
) external payable onlyComplianceOfficer nonReentrant;
```

### 3.2 On-chain guarantees

1. Recipient must be whitelisted (KYC done off-chain).
2. The `travelRuleHash` must not have been used before (no replay).
3. Payment succeeds only if the recipient accepts the value transfer.
4. `PaymentAudited` is emitted for every settled payment.

## 4. Regulatory Mapping by Jurisdiction

| Regime | Where | What the platform implements |
|---|---|---|
| EU MiCA (EU 2023/1114) | EU | EMT vs ART classification, transition ended **1 July 2026** (fully in force) |
| EU TFR / BE 2023/1113 | EU + CBK | Travel Rule data-package hash requirement |
| CBK Reg 2025 (Kosovo) | Kosovo | Licensing, Travel Rule Reg (25 Nov 2025), AML/CFT |
| Kosovo Law No. 08/L-295 | Kosovo | Crypto-assets legal definition |
| UK FCA Cryptoasset Regime | UK | FCA registration/authorization flows (simulated in matrix) |
| UK FSMA | UK | AML/CFT duties (simulated in matrix) |
| UK Travel Rule | UK | Mirror of TFR with UK FIU |
| FinCEN BSA/AML | US | SAR generation, structuring thresholds (AML engine) |
| FinCEN / SEC-CFTC Travel Rule | US | Travel Rule data packages (simulated) |
| US GAAP ASU 2023-08 | US | Fair-value accounting for crypto assets (journal accounts 1050/6260) |
| IFRS (IAS 12 etc.) | Global | Double-entry journal with exact Debit/Credit reconciliation |

## 5. AML / Travel Rule Engine Logic (Session 9 & 10)

The **Real-Time AML & Red Flag Engine** applies these rules:

1. **Unverified / sanctioned wallet** → immediate block with a compliance rejection banner (red flag).
2. **Amount ≥ €10,000** → Enhanced Due Diligence (EDD) warning (amber).
3. **Smurfing / structuring** → amount just below the threshold (e.g., €9,900) is detected as threshold evasion; a **FIU/SAR report** is generated.

## 6. GDPR Article Mapping (Off-Chain)

- Art. 5 (data minimization) — only hashed identifiers are on-chain.
- Art. 17 (erasure) — off-chain records can be erased without touching the chain.
- Art. 30 (records) — audit trail (tx hash, block, gas, travel rule hash) is retained on-chain by design.

## 7. Where to See It in the App

1. Tab 1 `EuroBridge B2B`:
   - KYC whitelist selector → unverified wallet = red block banner.
   - EDD banner for amounts ≥ €10,000.
   - “Simulate Smurfing (€9,900)” button → SAR alert.
   - Travel Rule hash = SHA-256 of the off-chain JSON payload (crypto.subtle).
   - IFRS journal entry (Debit = Credit) + CSV/JSON export + certificate.
2. Tab 2 `RWA Tokenization` — ERC-3643 vs ERC-20 transfer test.
3. Tab 3 `DeFi Risk & Treasury` — AMM (x·y=k) and Health Factor.
4. Tab 4 `Regulatory Matrix` — jurisdiction comparison table.