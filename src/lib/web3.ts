import type { BrowserProvider, Signer } from "ethers";

const SEPOLIA_CHAIN_ID = "0xaa36a7";
const LOCAL_CHAIN_ID = "0x539";
const ALLOWED_CHAIN_IDS = new Set([11155111n, 1337n]);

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

  const currentChainId = (await ethereum.request({ method: "eth_chainId" })) as string;
  if (
    currentChainId?.toLowerCase() !== LOCAL_CHAIN_ID &&
    currentChainId?.toLowerCase() !== SEPOLIA_CHAIN_ID
  ) {
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
    } catch (error) {
      const code = (error as { code?: number }).code;
      if (code === 4001) throw new Error("Switching network was cancelled.");
      throw new Error(
        "Sepolia is not available in your wallet. In MetaMask: Settings, Advanced, enable Show test networks.",
      );
    }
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
  const { Contract, parseEther, isAddress } = await import("ethers");
  if (!isAddress(input.contractAddress)) throw new Error("Invalid contract address.");
  if (!isAddress(input.recipientAddress)) throw new Error("Invalid recipient address.");
  if (!/^[0-9a-fA-F]{64}$/.test(input.travelHash))
    throw new Error("The Travel Rule hash must be 64 hex characters.");
  if (!input.invoiceId.trim()) throw new Error("Invoice ID is required.");

  const network = await input.connection.provider.getNetwork();
  if (!ALLOWED_CHAIN_IDS.has(network.chainId)) {
    throw new Error("Connect your wallet to Sepolia or Localhost 8545 (Ganache) first.");
  }

  const contract = new Contract(input.contractAddress, CONTRACT_ABI, input.connection.signer);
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
