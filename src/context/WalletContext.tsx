"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { BrowserProvider, Contract, formatUnits, parseUnits } from "ethers";
import {
  ERC20_ABI,
  MERCHANT_ADDRESS,
  REQUIRED_CHAIN_ID,
  TOKEN_ADDRESS,
  TOKEN_DECIMALS_MAP,
  TOKEN_SYMBOL,
  NETWORK_NAME,
  getTokenAddressForChain,
  getTokenSymbolForChain,
} from "@/lib/contracts";
import type { WalletState } from "@/types";

// ─── Types ───────────────────────────────────────────────────────────────────

interface WalletContextValue extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
  /** Ask MetaMask to switch to the required chain */
  switchNetwork: () => Promise<void>;
  /** Transfer `amount` token to the merchant. Returns the tx hash. */
  payWithToken: (amount: number) => Promise<string>;
  /** Sign a message and return { signature, address } */
  signMessage: (message: string) => Promise<{ signature: string; address: string }>;
}

// ─── Context ─────────────────────────────────────────────────────────────────

const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}

// ─── Ethereum window type helper ─────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EthereumProvider = any;

function getEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { ethereum?: EthereumProvider }).ethereum ?? null;
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>({
    account: null,
    chainId: null,
    tokenBalance: null,
    tokenSymbol: TOKEN_SYMBOL,
    isConnecting: false,
    error: null,
  });

  // ── Helpers ──────────────────────────────────────────────────────────────

  const getTokenDecimals = useCallback(
    async (provider: BrowserProvider, tokenAddr: string): Promise<number> => {
      const known = TOKEN_DECIMALS_MAP[tokenAddr.toLowerCase()];
      if (known !== undefined) return known;
      const contract = new Contract(tokenAddr, ERC20_ABI, provider);
      return Number(await contract.decimals());
    },
    []
  );

  const fetchBalance = useCallback(
    async (account: string, provider: BrowserProvider, chainId?: number): Promise<string> => {
      try {
        const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
          Promise.race([
            promise,
            new Promise<T>((_, reject) =>
              setTimeout(() => reject(new Error("timeout")), ms)
            ),
          ]);

        // Use passed chainId or ask MetaMask directly — never rely on ethers cache
        let resolvedChainId = chainId;
        if (!resolvedChainId) {
          const eth = getEthereum();
          const hex = eth
            ? await withTimeout(eth.request({ method: "eth_chainId" }) as Promise<string>, 3000)
            : null;
          resolvedChainId = hex ? parseInt(hex as string, 16) : 1;
        }

        const tokenAddr = getTokenAddressForChain(resolvedChainId);
        const contract = new Contract(tokenAddr, ERC20_ABI, provider);
        const [raw, decimals] = await withTimeout(
          Promise.all([
            contract.balanceOf(account),
            getTokenDecimals(provider, tokenAddr),
          ]),
          8000
        );
        return parseFloat(formatUnits(raw, decimals)).toFixed(3);
      } catch {
        return "—";
      }
    },
    [getTokenDecimals]
  );

  // ── Connect ──────────────────────────────────────────────────────────────

  const connect = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) {
      setState((s) => ({
        ...s,
        error: "MetaMask not detected. Please install the MetaMask extension.",
      }));
      return;
    }

    setState((s) => ({ ...s, isConnecting: true, error: null }));
    try {
      // Request accounts and chainId in parallel, reading chainId directly
      // from MetaMask (more reliable than ethers provider.getNetwork())
      const [accounts, chainIdHex] = await Promise.all([
        ethereum.request({ method: "eth_requestAccounts" }) as Promise<string[]>,
        ethereum.request({ method: "eth_chainId" }) as Promise<string>,
      ]);

      if (!accounts || accounts.length === 0) {
        throw new Error("No accounts returned from MetaMask.");
      }

      const chainId = parseInt(chainIdHex as string, 16);
      const account = accounts[0];
      const provider = new BrowserProvider(ethereum);

      const tokenSymbol = getTokenSymbolForChain(chainId);

      // Connect immediately, then fetch balance in background
      setState({
        account,
        chainId,
        tokenBalance: null,
        tokenSymbol,
        isConnecting: false,
        error: null,
      });

      // Non-blocking balance fetch — pass chainId so it doesn't re-detect
      fetchBalance(account, provider, chainId).then((tokenBalance) =>
        setState((s) => (s.account === account ? { ...s, tokenBalance } : s))
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect wallet.";
      setState((s) => ({ ...s, isConnecting: false, error: msg }));
    }
  }, [fetchBalance]);

  // ── Disconnect ───────────────────────────────────────────────────────────

  const disconnect = useCallback(() => {
    setState({
      account: null,
      chainId: null,
      tokenBalance: null,
      tokenSymbol: TOKEN_SYMBOL,
      isConnecting: false,
      error: null,
    });
  }, []);

  // ── Refresh balance ──────────────────────────────────────────────────────

  const refreshBalance = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum || !state.account) return;
    const provider = new BrowserProvider(ethereum);
    const tokenBalance = await fetchBalance(state.account, provider);
    setState((s) => ({ ...s, tokenBalance }));
  }, [fetchBalance, state.account]);

  // ── Pay with token ───────────────────────────────────────────────────────

  const payWithToken = useCallback(
    async (amount: number): Promise<string> => {
      const ethereum = getEthereum();
      if (!ethereum) throw new Error("MetaMask not available.");
      if (!state.account) throw new Error("Wallet not connected.");
      if (!MERCHANT_ADDRESS || MERCHANT_ADDRESS === "0xYourMerchantWalletAddressHere") {
        throw new Error(
          "Merchant address not configured. Please set NEXT_PUBLIC_MERCHANT_ADDRESS in .env.local"
        );
      }

      const provider = new BrowserProvider(ethereum);
      const network = await provider.getNetwork();
      const tokenAddr = getTokenAddressForChain(Number(network.chainId));
      const signer = await provider.getSigner();
      const decimals = await getTokenDecimals(provider, tokenAddr);

      const contract = new Contract(tokenAddr, ERC20_ABI, signer);
      const amountInWei = parseUnits(amount.toFixed(6), decimals);

      const tx = await contract.transfer(MERCHANT_ADDRESS, amountInWei);
      await tx.wait(1); // wait for 1 confirmation

      // Refresh balance after payment
      const tokenBalance = await fetchBalance(state.account, provider);
      setState((s) => ({ ...s, tokenBalance }));

      return tx.hash as string;
    },
    [fetchBalance, getTokenDecimals, state.account]
  );

  // ── Switch network ───────────────────────────────────────────────────────

  const switchNetwork = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) throw new Error("MetaMask not detected. Please install MetaMask.");

    const chainHex = "0x" + REQUIRED_CHAIN_ID.toString(16);
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chainHex }],
      });
    } catch (err: unknown) {
      const code = (err as { code?: number }).code;
      if (code === 4902 || code === -32603) {
        // Chain not in MetaMask yet — add it first
        await ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: chainHex,
            chainName: "Base Sepolia Testnet",
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://sepolia.base.org"],
            blockExplorerUrls: ["https://sepolia.basescan.org"],
          }],
        });
      } else if (code === 4001) {
        throw new Error("Switch request was rejected in MetaMask.");
      } else {
        throw new Error(
          err instanceof Error ? err.message : "Failed to switch network."
        );
      }
    }
  }, []);

  // ── Sign message ─────────────────────────────────────────────────────────

  const signMessage = useCallback(
    async (message: string): Promise<{ signature: string; address: string }> => {
      const ethereum = getEthereum();
      if (!ethereum) throw new Error("MetaMask not available.");
      const provider = new BrowserProvider(ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const signature = await signer.signMessage(message);
      return { signature, address };
    },
    []
  );

  // ── Listen to MetaMask events ────────────────────────────────────────────

  useEffect(() => {
    const ethereum = getEthereum();
    if (!ethereum) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = accounts as string[];
      if (list.length === 0) {
        disconnect();
      } else {
        setState((s) => ({ ...s, account: list[0] }));
      }
    };

    const handleChainChanged = async (chainIdHex: unknown) => {
      const newChainId = parseInt(chainIdHex as string, 16);
      const newSymbol = getTokenSymbolForChain(newChainId);
      // Update chain + symbol immediately, reset balance while refetching
      setState((s) => ({
        ...s,
        chainId: newChainId,
        tokenSymbol: newSymbol,
        tokenBalance: null,
      }));
      // Re-fetch balance for the new network
      const provider = new BrowserProvider(ethereum);
      const accounts = await provider.listAccounts();
      if (accounts.length > 0) {
        fetchBalance(accounts[0].address, provider, newChainId).then((tokenBalance) =>
          setState((s) => ({ ...s, tokenBalance }))
        );
      }
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener("accountsChanged", handleAccountsChanged);
      ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect, fetchBalance]);

  return (
    <WalletContext.Provider
      value={{ ...state, connect, disconnect, refreshBalance, switchNetwork, payWithToken, signMessage }}
    >
      {children}
    </WalletContext.Provider>
  );
}

// Export token symbol for convenience
export { TOKEN_SYMBOL };
