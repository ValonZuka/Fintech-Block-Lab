// Kompilon contracts/EuroBridgeAudit.sol dhe e teston në një zinxhir lokal (ganache). Nis me: npm run test:contract
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const solc = require("solc");
const ganache = require("ganache");
const { ethers } = require("ethers");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const source = readFileSync(path.join(root, "contracts", "EuroBridgeAudit.sol"), "utf8");
const findImport = (p) => {
  try {
    return { contents: readFileSync(path.join(root, "node_modules", p), "utf8") };
  } catch {
    return { error: `File not found: ${p}` };
  }
};
const out = JSON.parse(
  solc.compile(
    JSON.stringify({
      language: "Solidity",
      sources: { "EuroBridgeAudit.sol": { content: source } },
      settings: {
        optimizer: { enabled: true, runs: 200 },
        outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
      },
    }),
    { import: findImport },
  ),
);
const errors = (out.errors ?? []).filter((e) => e.severity === "error");
if (errors.length) {
  errors.forEach((e) => console.error(e.formattedMessage));
  process.exit(1);
}
const { abi, evm } = out.contracts["EuroBridgeAudit.sol"].EuroBridgeAudit;

const provider = new ethers.BrowserProvider(
  ganache.provider({ logging: { quiet: true }, chain: { chainId: 1337 } }),
);
const [owner, officer, , bob, eve] = await Promise.all(
  [0, 1, 2, 3, 4].map((i) => provider.getSigner(i)),
);
const factory = new ethers.ContractFactory(abi, "0x" + evm.bytecode.object, owner);
const c = await factory.deploy(await officer.getAddress());
await c.waitForDeployment();
const bobAddress = await bob.getAddress();
const hash = (n) => ethers.keccak256(ethers.toUtf8Bytes(`travel-${n}`));

// staticCall (eth_call) kthen emrin e gabimit të personalizuar
const revertName = async (promise) => {
  try {
    await promise;
    return "no revert";
  } catch (e) {
    return e.revert ? e.revert.name : `UNDECODED: ${e.shortMessage ?? e.message}`;
  }
};
const pay = (signer, to, h, invoice, value) =>
  c.connect(signer).executeCompliantPayment.staticCall(to, h, invoice, { value });

let passed = 0;
const check = (cond, msg) => {
  assert.ok(cond, msg);
  passed++;
  console.log("PASS", msg);
};

check((await c.owner()) === (await owner.getAddress()), "owner is the deployer");
check(
  (await revertName(pay(officer, bobAddress, hash(1), "INV-1", 1n))) === "NotWhitelisted",
  "unwhitelisted recipient is blocked",
);
await (await c.connect(owner).addToWhitelist(bobAddress)).wait();
check(
  (await revertName(pay(eve, bobAddress, hash(1), "INV-1", 1n))) === "NotAuthorized",
  "a stranger cannot pay",
);
check(
  (await revertName(pay(officer, bobAddress, ethers.ZeroHash, "INV-1", 1n))) ===
    "EmptyTravelRuleHash",
  "zero hash is rejected",
);
check(
  (await revertName(pay(officer, bobAddress, hash(1), "", 1n))) === "EmptyInvoice",
  "empty invoice is rejected",
);
check(
  (await revertName(pay(officer, bobAddress, hash(1), "INV-1", 0n))) === "ZeroAmount",
  "zero value is rejected",
);

const tx = await c
  .connect(officer)
  .executeCompliantPayment(bobAddress, hash(1), "INV-1", { value: ethers.parseEther("1") });
const rc = await tx.wait();
const gained =
  (await provider.getBalance(bobAddress, rc.blockNumber)) -
  (await provider.getBalance(bobAddress, rc.blockNumber - 1));
check(gained === ethers.parseEther("1"), "recipient receives exactly the value");
const log = rc.logs
  .map((l) => {
    try {
      return c.interface.parseLog(l);
    } catch {
      return null;
    }
  })
  .find(Boolean);
check(
  log?.name === "PaymentAudited" && log.args.invoiceId === "INV-1",
  "invoice id is readable from the event",
);
check(
  (await provider.getBalance(await c.getAddress(), rc.blockNumber)) === 0n,
  "the contract holds no funds",
);
check(
  (await revertName(pay(officer, bobAddress, hash(1), "INV-2", 1n))) === "DuplicateTravelRule",
  "a replayed Travel Rule hash is rejected",
);
await (await c.connect(owner).removeFromWhitelist(bobAddress)).wait();
check(
  (await revertName(pay(officer, bobAddress, hash(2), "INV-3", 1n))) === "NotWhitelisted",
  "a removed entity is blocked again",
);
check(
  (await revertName(c.connect(officer).addToWhitelist.staticCall(bobAddress))) !== "no revert",
  "the officer cannot edit the whitelist",
);

console.log(`\n${passed} checks passed`);
process.exit(0);
