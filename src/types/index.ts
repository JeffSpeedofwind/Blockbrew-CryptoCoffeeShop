// ─── Product ─────────────────────────────────────────────────────────────────

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number; // in USD (= USDT 1:1)
  category: "hot" | "cold" | "special" | "food";
  emoji: string;
  bgColor: string;
}

// ─── Cart ────────────────────────────────────────────────────────────────────

export interface CartItem {
  product: Product;
  quantity: number;
}

// ─── Order ───────────────────────────────────────────────────────────────────

export type OrderStatus = "pending" | "confirmed" | "failed";

export interface Order {
  id: string;            // UUID
  items: CartItem[];
  subtotal: number;      // USD / USDT amount
  walletAddress: string; // customer wallet
  txHash: string;        // on-chain transaction hash
  network: string;       // e.g. "Sepolia Testnet"
  chainId: number;
  tokenSymbol: string;   // e.g. "USDT"
  timestamp: number;     // Unix ms
  status: OrderStatus;
}

// ─── Wallet ──────────────────────────────────────────────────────────────────

export interface WalletState {
  account: string | null;
  chainId: number | null;
  tokenBalance: string | null; // formatted (e.g. "123.45")
  tokenSymbol: string;         // e.g. "USDT" or "aBasSepUSDT"
  isConnecting: boolean;
  error: string | null;
}

// ─── On-chain transfer event (used in admin) ─────────────────────────────────

export interface TransferEvent {
  txHash: string;
  from: string;
  amount: string;      // formatted USDT amount
  blockNumber: number;
  timestamp: number | null;
}
