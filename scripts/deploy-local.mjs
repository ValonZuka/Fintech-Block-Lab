import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const solc = require("solc");
const { ethers } = require("ethers");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// 1. Kompilo EuroBridgeAudit.sol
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

// 2. Lidhu me Ganache
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
const deployer = new ethers.Wallet(
  "0xd24aa5aa67ade46e0e91f49ace479c73a354abcf5cc4f172db2c15284c059a66",
  provider
);

const TEST_WALLET = "0x6Af0AF8Cd446E8566E5b1eEFb00Af36A1b51d768";
const SUPPLIER_WALLET = "0xEd52D747150Cae0Fc7ce204259a11B42A248be23";

console.log("Duke vendosur EuroBridgeAudit në Localhost 8545...");
const factory = new ethers.ContractFactory(abi, "0x" + evm.bytecode.object, deployer);

const contract = await factory.deploy(TEST_WALLET);
await contract.waitForDeployment();
const contractAddress = await contract.getAddress();

// 3. Shto furnitorin në Whitelist para se të kalojmë pronësinë
console.log("Duke shtuar furnitorin në Whitelist...");
const wlTx = await contract.addToWhitelist(SUPPLIER_WALLET);
await wlTx.wait();

// 4. Kalo pronësinë te Fintech ~ Test Wallet
const ownTx = await contract.transferOwnership(TEST_WALLET);
await ownTx.wait();

console.log("\n✅ Gjithçka gati!");
console.log("Contract Address:  ", contractAddress);
console.log("Owner & Officer:   ", TEST_WALLET);
console.log("Whitelisted Wallet:", SUPPLIER_WALLET);
