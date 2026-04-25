// ─── Contract configuration (reads from environment variables) ───────────────

export const MERCHANT_ADDRESS =
  process.env.NEXT_PUBLIC_MERCHANT_ADDRESS ?? "0xc1AA380fE8dD314A132cc491E2A45Ad9B21Ac569";

// USDT addresses per chain (used when env var not set or for auto-detection)
export const USDT_BY_CHAIN: Record<number, string> = {
  1:        "0xdAC17F958D2ee523a2206206994597C13D831ec7", // Ethereum Mainnet
  137:      "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", // Polygon
  42161:    "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", // Arbitrum One
  10:       "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", // Optimism
  56:       "0x55d398326f99059fF775485246999027B3197955", // BNB Chain (BSC-USD)
  11155111: "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06", // Sepolia Testnet
  84532:    "0xcE3CAae5Ed17A7AafCEEbc897DE843fA6CC0c018", // Base Sepolia Testnet
};

export const TOKEN_ADDRESS =
  process.env.NEXT_PUBLIC_TOKEN_ADDRESS ??
  "0xdAC17F958D2ee523a2206206994597C13D831ec7"; // fallback: USDT mainnet

/** Returns the correct token address for the connected chain */
export function getTokenAddressForChain(chainId: number): string {
  return USDT_BY_CHAIN[chainId] ?? TOKEN_ADDRESS;
}

export const TOKEN_SYMBOL =
  process.env.NEXT_PUBLIC_TOKEN_SYMBOL ?? "USDT";

// Token symbol per chain (overrides env var when auto-detecting)
export const TOKEN_SYMBOL_BY_CHAIN: Record<number, string> = {
  1:        "USDT",
  137:      "USDT",
  42161:    "USDT",
  10:       "USDT",
  56:       "USDT",
  11155111: "USDT",
  84532:    "aBasSepUSDT",
};

export function getTokenSymbolForChain(chainId: number): string {
  return TOKEN_SYMBOL_BY_CHAIN[chainId] ?? TOKEN_SYMBOL;
}

export const REQUIRED_CHAIN_ID = parseInt(
  process.env.NEXT_PUBLIC_CHAIN_ID ?? "11155111",
  10
);

export const NETWORK_NAME =
  process.env.NEXT_PUBLIC_NETWORK_NAME ?? "Sepolia Testnet";

// ─── Minimal ERC-20 ABI (only functions we need) ─────────────────────────────

export const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
] as const;

// ─── Known token info (decimals) by address (lowercase) ──────────────────────

export const TOKEN_DECIMALS_MAP: Record<string, number> = {
  // USDT mainnet
  "0xdac17f958d2ee523a2206206994597c13d831ec7": 6,
  // aUSDT Aave v3 mainnet
  "0x23878914efe38d27c4d67ab83ed1b93a74d4086a": 6,
  // USDT Polygon
  "0xc2132d05d31c914a87c6611c10748aeb04b58e8f": 6,
  // USDT Arbitrum
  "0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9": 6,
  // aBasSepUSDT – Aave Base Sepolia Testnet
  "0xce3caae5ed17a7aafceebc897de843fa6cc0c018": 6,
};

// ─── Block explorer URLs by chain ID ─────────────────────────────────────────

export const EXPLORER_MAP: Record<number, string> = {
  1:        "https://etherscan.io",
  137:      "https://polygonscan.com",
  42161:    "https://arbiscan.io",
  10:       "https://optimistic.etherscan.io",
  56:       "https://bscscan.com",
  11155111: "https://sepolia.etherscan.io",
  84532:    "https://sepolia.basescan.org",
};

export function getTxUrl(txHash: string, chainId: number): string {
  const base = EXPLORER_MAP[chainId] ?? "https://etherscan.io";
  return `${base}/tx/${txHash}`;
}

export function getAddressUrl(address: string, chainId: number): string {
  const base = EXPLORER_MAP[chainId] ?? "https://etherscan.io";
  return `${base}/address/${address}`;
}
