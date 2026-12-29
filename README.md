# AQUILYNX FinTech & Blockchain Lab — `fintech.aquilynx.tech`

**Programmable Finance, Institutional Precision** — Interactive FinTech, Compliance & Web3 laboratory built by **AQUILYNX L.L.C. (Prishtinë, Kosovë)**. Covers the complete 12-session FinTech curriculum: regulated payments, Travel Rule, IFRS accounting, RWA tokenization (ERC-3643), DeFi risk, and the EU · UK · US · XK regulatory matrix.

## 📁 Project Structure

```text
Fintech-Block-Lab/
├── index.html                  # Main interactive multi-module dashboard (4 lab tabs)
├── styles.css                  # Obsidian & Gold design system, animations, print/PDF styles
├── app.js                      # State, Ethers.js v6 Web3, AML/Travel Rule engine, IFRS, DeFi & RWA labs
├── i18n.js                     # Full SQ (Albanian) / EN (English) dictionary — instant bilingual toggle
├── contracts/
│   └── EuroBridgeAudit.sol     # Solidity ^0.8.20 — KYC whitelist, Travel Rule hash logging, RBAC, ReentrancyGuard
├── docs/
│   ├── ARCHITECTURE.md         # On-Chain vs Off-Chain GDPR & regulatory architecture
│   └── PRESENTATION_8MIN.md    # 8-minute capstone jury presentation script & Q&A defense
└── README.md
```

## 🚀 Run Locally (Zero Build)

The platform is pure static HTML/CSS/JS — no bundler, no npm install.

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open: **http://127.0.0.1:8080**

> Google Fonts (Inter + JetBrains Mono) and Ethers.js v6 load from CDN; the lab degrades gracefully to simulation mode if offline.

## 🔗 Deploy Sepolia Testnet (Optional — Live Web3 Mode)

1. **Compile & deploy** `contracts/EuroBridgeAudit.sol` with Remix (https://remix.ethereum.org) or Foundry:
   ```bash
   forge init && forge build
   forge create contracts/EuroBridgeAudit.sol:EuroBridgeAudit \
     --constructor-args <COMPLIANCE_OFFICER_ADDRESS> \
     --rpc-url https://sepolia.infura.io/v3/<KEY> --private-key <DEPLOY_KEY>
   ```
2. **Whitelist counterparties** via `addToWhitelist(address)` (owner only).
3. In the app: **connect MetaMask** (Sepolia, chainId `0xaa36a7`), paste the deployed contract address into the *Smart Contract Address* field, and execute — the app then broadcasts a real transaction with a live Etherscan link. With no wallet or address, everything runs in **Audit Simulation Mode**.

## 🌐 Publish

- **Cloudflare Tunnel (custom domain `fintech.aquilynx.tech`):**
  ```bash
  cloudflared tunnel --url http://127.0.0.1:8080
  # or with a named tunnel + CNAME fintech.aquilynx.tech → <tunnel-id>.cfargotunnel.com
  cloudflared tunnel route dns aquilynx fintech.aquilynx.tech
  ```
- **GitHub Pages:** push to a repo, then Settings → Pages → Deploy from branch (`/root`).
- **Vercel:** `vercel --prod` (framework preset: *Other*, output dir: repo root).

## 🧪 Verification Checklist

- [x] All relative paths (`./styles.css`, `./app.js`, `./i18n.js`) match exact filenames
- [x] `node --check app.js` and `node --check i18n.js` pass with zero syntax errors
- [x] Balanced HTML tags across all 4 tabs
- [x] Ethers.js v6 (UMD) via jsDelivr CDN + Google Fonts Inter/JetBrains Mono

## 📜 License & Attribution

Educational compliance demonstration platform — no real transactions. © AQUILYNX L.L.C., Prishtinë, Kosovë.