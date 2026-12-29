/* ============================================================
   AQUILYNX FinTech & Blockchain Lab — app.js
   Web3/AML/IFRS/RWA/DeFi/RegMatrix logic for all 4 lab tabs.
   ============================================================ */

/* ── EuroBridge B2B State ── */
let provider, signer, userAddress;
let auditHistory = [];
let isSimulatedMode = true;

const KYC_ENTITIES = {
  verified_de: {
    name: "Müller Logistik GmbH",
    country: "DE",
    vat: "DE298347123",
    status: "verified",
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  },
  verified_al: {
    name: "AlbaTech Solutions Sh.p.k",
    country: "AL",
    vat: "L81928374A",
    status: "verified",
    address: "0x3C44CdDDB6a900fa2b585de295DDc1E2F83EC375",
  },
  unverified_risk: {
    name: "Unverified Mixer-Linked Wallet",
    country: "—",
    vat: "—",
    status: "unverified",
    address: "0x000000000000000000000000000000000000dEaD",
  },
};

const ABL = [
  "function executeCompliantPayment(address payable recipient, bytes32 travelRuleHash, string calldata invoiceId) external payable",
  "function whitelistedEntities(address) view returns (bool)",
  "function recordedTravelRuleHashes(bytes32) view returns (bool)",
];

/* ── Module Helpers ── */
function $ (sel) { return document.querySelector(sel); }
function $$ (sel) { return document.querySelectorAll(sel); }

function simulateTxHash() {
  return "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map(b => b.toString(16).padStart(2, "0")).join("");
}
function simulateBlockNumber() { return Math.floor(Math.random() * 9000000) + 6000000; }
function simulateGasUsed() { return (21000 + Math.floor(Math.random() * 50000)).toLocaleString(); }

/* ── Translation placeholder: bind t() used by inline handlers ── */
function t(key) {
  return (I18N && I18N[CURRENT_LANG] && I18N[CURRENT_LANG][key]) || key;
}

/* ── Tab Switching ── */
function openTab(tabId) {
  $$(".lab-tab").forEach((t) => { t.classList.add("hidden"); });
  $$(".nav-item").forEach((n) => n.classList.remove("text-gold"));
  const active = $(`#${tabId}`);
  if (active) active.classList.remove("hidden");
  const nav = $(`.nav-item[href="#${tabId}"]`);
  if (nav) nav.classList.add("text-gold");
}

/* ── Travel Rule SHA-256 Hash ── */
async function computeTravelRuleHash(payloadObj) {
  const json = JSON.stringify(payloadObj);
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(json));
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ── AML / EDD Engine ── */
function checkAML() {
  const amountInput = $("#amountEur");
  const recipientSelect = $("#recipientSelect");
  const amlAlert = $("#amlAlert");
  const executeBtn = $("button[onclick*='processPayment']");

  if (!amountInput || !recipientSelect || !amlAlert) return;

  const amount = parseFloat(amountInput.value) || 0;
  const key = recipientSelect.value;
  const entity = KYC_ENTITIES[key];

  // Hide alert first
  amlAlert.classList.add("hidden");
  amlAlert.innerHTML = "";

  // Block unverified entity
  if (entity && entity.status === "unverified") {
    amlAlert.classList.remove("hidden");
    amlAlert.className =
      "mb-4 p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 text-xs flex items-center gap-2 aml-block";
    amlAlert.innerHTML = `<span>🚫</span><strong>${t("aml_block_title")}</strong><br>${t("aml_block_body")}`;
    if (executeBtn) executeBtn.disabled = true;
    return;
  }

  // EDD warning for >= €10,000
  if (amount >= 10000) {
    amlAlert.classList.remove("hidden");
    amlAlert.className =
      "mb-4 p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs flex items-center gap-2";
    amlAlert.innerHTML = `<span>⚠️</span><strong>${t("edd_title")}</strong><br>${t("eb_edd")}`;
    if (executeBtn) executeBtn.disabled = false;
    return;
  }

  if (executeBtn) executeBtn.disabled = false;
}

/* ── Recipient Selector Change Handler ── */
function handleRecipientChange() {
  const select = $("#recipientSelect");
  const addressInput = $("#recipientAddress");
  if (!select || !addressInput) return;
  const entity = KYC_ENTITIES[select.value];
  if (entity && entity.address) addressInput.value = entity.address;
  checkAML();
}

/* ── Smurfing Simulation ── */
function simulateSmurfing() {
  const amountInput = $("#amountEur");
  const amlAlert = $("#amlAlert");
  if (!amountInput || !amlAlert) return;

  amountInput.value = 9900;
  checkAML();

  amlAlert.classList.remove("hidden");
  amlAlert.className =
    "mb-4 p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 text-xs flex items-center gap-2 aml-block";
  amlAlert.innerHTML = `<span>🚩</span><strong>${t("aml_smurf_title")}</strong><br>${t("aml_smurf_body")}<br><br><span class="text-red-400">${t("aml_smurf_sar")}<code>SAR-INV-${Date.now()}</code></span>`;

  const executeBtn = $("button[onclick*='processPayment']");
  if (executeBtn) executeBtn.disabled = true;
}

/* ── Process Payment (EuroBridge) ── */
async function processPayment(live = false) {
  const senderInput = $("#senderName");
  const invoiceInput = $("#invoiceId");
  const recipientSelect = $("#recipientSelect");
  const recipientInput = $("#recipientAddress");
  const amountInput = $("#amountEur");
  const contractInput = $("#contractAddress");

  if (!senderInput || !invoiceInput || !recipientSelect || !recipientInput || !amountInput) return;

  const sender = senderInput.value;
  const invoiceId = invoiceInput.value;
  const recipientKey = recipientSelect.value;
  const recipientEntity = KYC_ENTITIES[recipientKey];
  const recipientAddress = recipientInput.value;
  const amount = parseFloat(amountInput.value) || 0;

  const amlAlert = $("#amlAlert");
  if (amlAlert && !amlAlert.classList.contains("hidden") && amlAlert.classList.contains("aml-block")) {
    return; // blocked: unverified wallet / smurfing
  }

  // EDD or normal notice
  const edd = amount >= 10000 ? "EDD" : "Normal";

  // Travel Rule payload (PII kept off-chain)
  const travelPayload = {
    originator: { name: sender, nui: "811234567", jurisdiction: "XK" },
    beneficiary: { name: recipientEntity.name, vat: recipientEntity.vat },
    invoiceId,
    amountEUR: amount,
    timestamp: new Date().toISOString(),
  };
  const travelHash = await computeTravelRuleHash(travelPayload);

  // Simulated tx
  const txHash = simulateTxHash();
  const block = simulateBlockNumber();
  const gas = simulateGasUsed();

  // Journal entry
  const journal = [
    { account: "4010", name: "Accounts Payable", debit: amount.toFixed(2), credit: "0.00" },
    { account: "6270", name: "Network / Gas Fees", debit: "0.00", credit: amount.toFixed(2) },
    { account: "1050", name: "Digital Assets / Stablecoins EURC", debit: "0.00", credit: "0.00" },
  ];

  const entry = {
    id: Date.now(),
    txHash,
    block,
    gas,
    invoiceId,
    sender,
    recipient: recipientEntity.name,
    recipientAddress,
    amount,
    travelHash,
    timestamp: new Date().toISOString(),
    edd,
    journal,
  };

  auditHistory.unshift(entry);
  renderAuditLog();
  renderJournal(entry);
  renderCertificate(entry);

  // Show outputs
  $("#auditOutput").classList.remove("hidden");
  $("#emptyState").classList.add("hidden");

  // Hash/tx fills
  const outHash = $("#outHash");
  const outTx = $("#outTx");
  const outBlock = $("#outBlock");
  const outGas = $("#outGas");
  const etherscanLink = $("#etherscanLink");

  if (outHash) outHash.textContent = travelHash;
  if (outTx) outTx.textContent = txHash;
  if (outBlock) outBlock.textContent = block;
  if (outGas) outGas.textContent = gas;
  if (etherscanLink) etherscanLink.href = `https://sepolia.etherscan.io/tx/${txHash}`;

  // Optional live Web3 broadcast
  if (live && provider && signer) {
    try {
      const contractAddr = contractInput && contractInput.value.trim();
      if (contractAddr) {
        const contract = new ethers.Contract(contractAddr, ABL, signer);
        const tx = await contract.executeCompliantPayment(recipientAddress, travelHash, invoiceId);
        await tx.wait();
        if (outTx) outTx.textContent = tx.hash;
      }
    } catch (err) {
      console.error("Live tx failed:", err);
    }
  }
}

/* ── Render Journal ── */
function renderJournal(entry) {
  const body = $("#journalBody");
  if (!body) return;
  body.innerHTML = entry.journal.map((j) => `
    <tr>
      <td class="font-mono text-sm">${j.account}</td>
      <td class="font-mono text-sm">${j.name}</td>
      <td class="text-right font-mono text-sm text-emerald-400">${j.debit}</td>
      <td class="text-right font-mono text-sm text-emerald-400">${j.credit}</td>
    </tr>
  `).join("");
  const totalDebit = entry.journal.reduce((s, j) => s + parseFloat(j.debit), 0);
  const totalCredit = entry.journal.reduce((s, j) => s + parseFloat(j.credit), 0);
  const bal = $("#balanceNote");
  if (bal) bal.textContent = totalDebit === totalCredit ? t("eb_balance_ok") : "";
}

/* ── Render Certificate ── */
function renderCertificate(entry) {
  const cert = $("#certOutput");
  if (!cert) return;
  cert.innerHTML = `
    <div class="bg-card border border-base p-4 rounded-xl">
      <div class="text-xs font-bold text-emerald-400 uppercase mb-2">${t("eb_cert_title")}</div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs mb-2">
        <div><span class="text-secondary">Invoice:</span> ${entry.invoiceId}</div>
        <div><span class="text-secondary">Tx Hash:</span> <span class="font-mono">${entry.txHash}</span></div>
        <div><span class="text-secondary">Travel Rule Hash:</span> <span class="font-mono">${entry.travelHash}</span></div>
        <div><span class="text-secondary">Block:</span> ${entry.block}</div>
        <div><span class="text-secondary">Amount:</span> €${entry.amount.toFixed(2)}</div>
        <div><span class="text-secondary">Date:</span> ${new Date(entry.timestamp).toLocaleString()}</div>
      </div>
    </div>`;
}

/* ── Render Audit Log ── */
function renderAuditLog() {
  const log = $("#auditLog");
  if (!log) return;
  if (auditHistory.length === 0) {
    log.innerHTML = `<p class="text-muted">${t("eb_audit_log_empty")}</p>`;
    return;
  }
  log.innerHTML = auditHistory.map((e) => `
    <div class="bg-card p-2 rounded border border-base text-xs border-dashed border-slate-800">
      <div class="font-mono text-sm text-emerald-400">${e.txHash}</div>
      <div>${e.invoiceId} · €${e.amount.toFixed(2)} · ${e.recipient}</div>
      <div class="text-muted text-xs">${new Date(e.timestamp).toLocaleString()} · ${e.edd}</div>
    </div>`).join("");
}

/* ── Exports ── */
function exportCSV() {
  if (auditHistory.length === 0) return alert("No transactions to export.");
  const rows = auditHistory.map((e) => ({
    id: e.id,
    invoice_id: e.invoiceId,
    sender: e.sender,
    recipient: e.recipient,
    recipient_address: e.recipientAddress,
    amount_eur: e.amount,
    tx_hash: e.txHash,
    travel_rule_hash: e.travelHash,
    block: e.block,
    timestamp: e.timestamp,
    edd: e.edd,
  }));
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map(r => headers.map(h => `"${r[h]}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AQUILYNX_IFRS_Audit_Ledger_2026.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function exportJSON() {
  if (auditHistory.length === 0) return alert("No transactions to export.");
  const blob = new Blob([JSON.stringify(auditHistory, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AQUILYNX_DAC8_CARF_Export_2026.json";
  a.click();
  URL.revokeObjectURL(url);
}

/* ── RWA Module ── */
function handleRwaTry(type) {
  const result = $("#rwaResult");
  if (!result) return;
  if (type === "erc20") {
    result.innerHTML = `
      <div class="bg-card p-3 rounded border border-base text-sm">
        <div class="text-xs font-bold text-amber-500 uppercase mb-1">ERC-20 Transfer</div>
        <div class="text-red-500">${t("rwa_erc20_pass")}</div>
      </div>`;
  } else if (type === "erc3643-block") {
    result.innerHTML = `
      <div class="bg-card p-3 rounded border border-base text-sm">
        <div class="text-xs font-bold text-red-500 uppercase mb-1">ERC-3643 Blocked</div>
        <div class="text-amber-400">${t("rwa_erc3643_block")}</div>
      </div>`;
  } else {
    result.innerHTML = `
      <div class="bg-card p-3 rounded border border-base text-sm">
        <div class="text-xs font-bold text-emerald-500 uppercase mb-1">ERC-3643 Allowed</div>
        <div class="text-emerald-300">${t("rwa_try_erc3643_ok")}</div>
      </div>`;
  }
}

/* ── DeFi AMM Module ── */
let defiState = { eth: 1000, eurc: 2000000 };

function updateAMM() {
  const eth = parseFloat($("#ammEth").value) || 0;
  const eurc = parseFloat($("#ammEurc").value) || 0;
  defiState = { eth, eurc };
  const k = eth * eurc;
  const spot = eurc / eth;

  $("#ammK").textContent = k.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  $("#ammSpot").textContent = spot.toFixed(2);
}

function runSwap() {
  const eth = parseFloat($("#ammEth").value) || 0;
  const eurc = parseFloat($("#ammEurc").value) || 0;
  const inAmt = parseFloat($("#swapIn").value) || 0;
  if (!eth || !eurc || !inAmt) return;

  const fee = 0.003;
  const inAfterFee = inAmt * (1 - fee);
  const k = eth * eurc;
  const newReserveEurc = eurc + inAfterFee;
  const newReserveEth = k / newReserveEurc;
  const outAmt = eth - newReserveEth;
  const priceImpact = ((outAmt / inAmt) / (eth / eurc) - 1) * 100;

  $("#ammOut").textContent = outAmt.toFixed(6);
  $("#ammPriceImpact").textContent = Math.abs(priceImpact).toFixed(2) + "%";
  $("#ammFee").textContent = (inAmt * fee).toFixed(4);

  // Update reserves after swap
  $("#ammEth").value = newReserveEth.toFixed(4);
  $("#ammEurc").value = newReserveEurc.toFixed(0);
  updateAMM();
}

/* ── DeFi Health Factor Module ── */
function updateHealthFactor() {
  const collateral = parseFloat($("#hfCollateral").value) || 0;
  const ltv = parseFloat($("#hfLtv").value) || 0;
  const borrowed = parseFloat($("#hfBorrowed").value) || 0;

  const maxBorrow = collateral * (ltv / 100);
  const hf = borrowed > 0 ? maxBorrow / borrowed : 999;

  const hfEl = $("#hfValue");
  const hfBadge = $("#hfBadge");
  if (hfEl) hfEl.textContent = hf.toFixed(2);

  if (hfEl) {
    hfEl.className = "font-mono text-2xl font-bold " +
      (hf >= 1.25 ? "text-emerald-400" : hf >= 1.0 ? "text-amber-400" : "text-red-500");
  }
  if (hfBadge) {
    if (hf >= 1.25) { hfBadge.textContent = t("defi_hf_safe"); hfBadge.className = "status-safe px-2 py-1 rounded text-xs font-bold"; }
    else if (hf >= 1.0) { hfBadge.textContent = t("defi_hf_warn"); hfBadge.className = "status-warning px-2 py-1 rounded text-xs font-bold"; }
    else { hfBadge.textContent = t("defi_hf_liq"); hfBadge.className = "status-block-badge px-2 py-1 rounded text-xs font-bold"; }
  }

  return hf;
}

function applyStressTest(type) {
  if (type === "2020") {
    $("#hfCollateral").value = (parseFloat($("#hfCollateral").value || 0) * 0.57).toFixed(2);
  } else if (type === "ust") {
    $("#hfCollateral").value = (parseFloat($("#hfCollateral").value || 0) * 0.65).toFixed(2);
  }
  updateHealthFactor();
}

function resetDefi() {
  $("#ammEth").value = "1000";
  $("#ammEurc").value = "2000000";
  $("#swapIn").value = "1000";
  updateAMM();
  $("#hfCollateral").value = "100";
  $("#hfLtv").value = "75";
  $("#hfBorrowed").value = "60";
  updateHealthFactor();
}

/* ── Regulatory Matrix ── */
const REGULATORY_DATA = [
  { jurisdiction: "European Union", regulation: "MiCA (EU 2023/1114)", status: "transition", accounting: "IFRS / Fair value", filter: "eu" },
  { jurisdiction: "European Union", regulation: "TFR Travel Rule (EU 2023/1113)", status: "active", accounting: "IFRS", filter: "eu" },
  { jurisdiction: "European Union", regulation: "PSD2 / PSD3 & PSR", status: "transition", accounting: "IFRS", filter: "eu" },
  { jurisdiction: "European Union", regulation: "Digital Euro Roadmap", status: "roadmap", accounting: "N/A", filter: "eu" },
  { jurisdiction: "European Union", regulation: "DAC8 Tax Reporting (CARF)", status: "active", accounting: "IFRS / Tax", filter: "eu" },
  { jurisdiction: "United Kingdom", regulation: "FCA Cryptoasset Regime", status: "active", accounting: "UK GAAP / IFRS", filter: "uk" },
  { jurisdiction: "United Kingdom", regulation: "FSMA", status: "active", accounting: "UK GAAP", filter: "uk" },
  { jurisdiction: "United Kingdom", regulation: "UK Travel Rule", status: "active", accounting: "UK GAAP / IFRS", filter: "uk" },
  { jurisdiction: "United States", regulation: "FinCEN BSA / AML", status: "active", accounting: "US GAAP (ASU 2023-08)", filter: "us" },
  { jurisdiction: "United States", regulation: "FinCEN Travel Rule", status: "active", accounting: "US GAAP", filter: "us" },
  { jurisdiction: "United States", regulation: "SEC / CFTC Oversight", status: "active", accounting: "US GAAP", filter: "us" },
  { jurisdiction: "Kosovo", regulation: "Law No. 08/L-295 on Crypto-Assets", status: "active", accounting: "IFRS / Local GAAP", filter: "xk" },
  { jurisdiction: "Kosovo", regulation: "CBK Licensing Regulation (29 Aug 2025)", status: "active", accounting: "IFRS", filter: "xk" },
  { jurisdiction: "Kosovo", regulation: "CBK Travel Rule Regulation (25 Nov 2025)", status: "active", accounting: "IFRS", filter: "xk" },
  { jurisdiction: "Albania", regulation: "ATK Audit Trail Requirements", status: "active", accounting: "IFRS / Local GAAP", filter: "xk" },
];

function renderRegMatrix(filter = "all") {
  const tbody = $("#regMatrixBody");
  if (!tbody) return;
  const filtered = filter === "all" ? REGULATORY_DATA : REGULATORY_DATA.filter(d => d.filter === filter);
  tbody.innerHTML = filtered.map((d) => {
    const badgeClass = d.status === "active" ? "status-safe" : d.status === "transition" ? "status-warning" : "text-muted";
    return `
      <tr>
        <td class="font-mono text-sm">${d.jurisdiction}</td>
        <td class="text-sm">${d.regulation}</td>
        <td><span class="badge ${badgeClass}">${d.status}</span></td>
        <td class="text-sm text-muted">${d.accounting}</td>
      </tr>`;
  }).join("");
}

function filterRegMatrix(val) {
  renderRegMatrix(val);
  $$(".reg-filter-btn").forEach(b => b.classList.remove("text-gold", "border-gold"));
  const active = $(`.reg-filter-btn[data-filter="${val}"]`);
  if (active) { active.classList.add("text-gold", "border-gold"); }
}

/* ── Wallet Connect (simulated / live) ── */
async function connectWallet() {
  if (typeof window.ethereum !== "undefined") {
    try {
      provider = new ethers.BrowserProvider(window.ethereum);
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xaa36a7" }] }).catch(() => {});
      signer = await provider.getSigner();
      userAddress = await signer.getAddress();
      const el = $("#walletStatus");
      if (el) { el.textContent = `Statusi: ${userAddress.slice(0,6)}…${userAddress.slice(-4)} (Sepolia)`; el.className = "text-xs bg-emerald-500/20 px-3 py-2 rounded-lg text-emerald-400 border border-emerald-500/30"; }
      isSimulatedMode = false;
    } catch (err) {
      console.error("Wallet connect error:", err);
    }
  } else {
    alert("MetaMask not detected. Running in simulation mode.");
    isSimulatedMode = true;
  }
}

/* ── Process payment wrapper for HTML inline handlers ── */
window.processPayment = processPayment;
window.simulateSmurfing = simulateSmurfing;
window.checkAML = checkAML;
window.connectWallet = connectWallet;
window.exportCSV = exportCSV;
window.exportJSON = exportJSON;
window.handleRwaTry = handleRwaTry;
window.runSwap = runSwap;
window.updateAMM = updateAMM;
window.updateHealthFactor = updateHealthFactor;
window.applyStressTest = applyStressTest;
window.resetDefi = resetDefi;
window.filterRegMatrix = filterRegMatrix;
window.openTab = openTab;
window.t = t;
window.handleRecipientChange = handleRecipientChange;

function init() {
  renderRegMatrix("all");
  updateAMM();
  updateHealthFactor();
  if (typeof window.ethereum !== "undefined") {
    const ws = $("#walletStatus");
    if (ws) ws.textContent = t("wallet_ready");
  }
}

document.addEventListener("DOMContentLoaded", init);