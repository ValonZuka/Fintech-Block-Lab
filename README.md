# FinTech Block Lab

Interactive lab for the **FinTech & Blockchain Applications** course (AQUILYNX Academy). It turns the course topics into four hands-on tools:

1. **EuroBridge: regulated payments.** AML checks, a Travel Rule payload hash, an audit ledger and a simplified journal entry. Runs as a simulation or against a contract on Sepolia.
2. **DeFi lab.** Constant-product swap (`x * y = k`), health factor and collateral stress scenarios.
3. **RWA lab.** Tokenization of a real-world asset.
4. **Regulatory matrix.** EU, UK, US, Kosovo and Albania side by side.

> Educational only. Compliance rules are simplified for teaching (for example the €10,000 threshold) and are not legal or accounting advice. The contract is a lab example and has not been audited.

## Run

```sh
npm install
npm run dev            # app
npm test               # logic tests
npm run test:contract  # compiles and tests contracts/EuroBridgeAudit.sol on a local chain
npm run build
```

## Live mode (Sepolia)

1. Deploy `contracts/EuroBridgeAudit.sol` in Remix (OpenZeppelin Contracts 5.x), passing the compliance officer address to the constructor.
2. As owner, call `addToWhitelist` for the recipient.
3. In the app: connect MetaMask on Sepolia, paste the contract address and send a payment as the compliance officer. Use test wallets only.

## Structure

- `src/components/lab/` the four labs, `src/lib/lab-logic.ts` the tested logic, `src/lib/web3.ts` the wallet and contract calls
- `contracts/` the Solidity contract, `scripts/test-contract.mjs` its tests
- `docs/` architecture notes and the 8-minute presentation script

Part of the course material; see the course repository for the lectures.
