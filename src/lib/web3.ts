import type { BrowserProvider, Signer } from "ethers";

const SEPOLIA_CHAIN_ID = "0xaa36a7";

const CONTRACT_ABI = [
  "function executeCompliantPayment(address payable recipient, bytes32 travelRuleHash, string calldata invoiceId) external payable",
];

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export type WalletConnection = {
  provider: BrowserProvider;
  signer: Signer;
  address: string;
};

export class WalletUnavailableError extends Error {
  constructor() {
    super("MetaMask not detected");
    this.name = "WalletUnavailableError";
  }
}

export async function connectSepoliaWallet(): Promise<WalletConnection> {
  const ethereum = window.ethereum;
  if (!ethereum) throw new WalletUnavailableError();

  await ethereum.request({ method: "eth_requestAccounts" });
  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    });
  } catch {
    await ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: SEPOLIA_CHAIN_ID,
          chainName: "Sepolia",
          nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
          rpcUrls: ["https://rpc.sepolia.org"],
          blockExplorerUrls: ["https://sepolia.etherscan.io"],
        },
      ],
    });
  }

  const { BrowserProvider } = await import("ethers");
  const provider = new BrowserProvider(ethereum);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}

export async function executeLivePayment(input: {
  connection: WalletConnection;
  contractAddress: string;
  recipientAddress: string;
  travelHash: string;
  invoiceId: string;
  ethValue: string;
}) {
  const { Contract, parseEther } = await import("ethers");
  const contract = new Contract(
    input.contractAddress,
    CONTRACT_ABI,
    input.connection.signer,
  );
  const executeCompliantPayment = contract.getFunction("executeCompliantPayment");
  const transaction = await executeCompliantPayment(
    input.recipientAddress,
    `0x${input.travelHash}`,
    input.invoiceId,
    { value: parseEther(input.ethValue) },
  );
  const receipt = await transaction.wait();
  if (!receipt) throw new Error("Transaction receipt unavailable");

  return {
    txHash: transaction.hash as string,
    block: receipt.blockNumber as number,
    gas: (receipt.gasUsed as bigint).toLocaleString("en-US"),
  };
}
