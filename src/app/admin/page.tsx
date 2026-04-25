"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { verifyMessage, JsonRpcProvider, Contract, formatUnits } from "ethers";
import { useWallet } from "@/context/WalletContext";
import type { SalesSummary } from "@/lib/store";
import {
  MERCHANT_ADDRESS,
  NETWORK_NAME,
  TOKEN_SYMBOL,
  ERC20_ABI,
  getTxUrl,
  REQUIRED_CHAIN_ID,
} from "@/lib/contracts";

// ─── Auth ─────────────────────────────────────────────────────────────────────

const AUTH_KEY = "admin_auth_expires";

function isAuthValid(): boolean {
  if (typeof window === "undefined") return false;
  return Date.now() < Number(sessionStorage.getItem(AUTH_KEY) ?? "0");
}
function saveAuth() {
  sessionStorage.setItem(AUTH_KEY, String(Date.now() + 60 * 60 * 1000));
}
function clearAuth() {
  sessionStorage.removeItem(AUTH_KEY);
}

// ─── On-chain transaction type ────────────────────────────────────────────────

interface ChainTx {
  txHash: string;
  from: string;
  amount: string;
  blockNumber: number;
  timestamp: number | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const { account, connect, disconnect, isConnecting, signMessage, error } = useWallet();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isSigning, setIsSigning] = useState(false);

  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [chainTxs, setChainTxs] = useState<ChainTx[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);
  const [txError, setTxError] = useState("");

  useEffect(() => {
    if (isAuthValid()) setIsAuthenticated(true);
  }, []);

  // ── Load on-chain transactions ──────────────────────────────────────────────

  const loadChainTransactions = useCallback(async () => {
    setLoadingTxs(true);
    setTxError("");
    try {
      const provider = new JsonRpcProvider("https://sepolia.base.org");
      const contract = new Contract(
        "0xcE3CAae5Ed17A7AafCEEbc897DE843fA6CC0c018",
        ERC20_ABI,
        provider
      );

      // Base Sepolia ~2s/block → 24h ≈ 43,200 blocks
      // RPC limits eth_getLogs to 10,000 block range → chunk the queries
      const CHUNK = 9000;
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = currentBlock - 43200; // ~24 hours back

      const filter = contract.filters.Transfer(null, MERCHANT_ADDRESS);

      // Build chunk ranges and query in parallel
      const chunks: [number, number][] = [];
      for (let start = fromBlock; start <= currentBlock; start += CHUNK) {
        chunks.push([start, Math.min(start + CHUNK - 1, currentBlock)]);
      }

      const chunkResults = await Promise.all(
        chunks.map(([start, end]) => contract.queryFilter(filter, start, end))
      );
      const events = chunkResults.flat();

      // Fetch block timestamps
      const blockNums = Array.from(new Set(events.map((e) => e.blockNumber)));
      const blockTimestamps: Record<number, number> = {};
      await Promise.all(
        blockNums.map(async (bn) => {
          try {
            const block = await provider.getBlock(bn);
            if (block) blockTimestamps[bn] = block.timestamp * 1000;
          } catch { /* ignore */ }
        })
      );

      // Today's midnight (local time)
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayStartMs = todayStart.getTime();

      const allTxs: ChainTx[] = events.map((e) => {
        const log = e as unknown as {
          transactionHash: string;
          blockNumber: number;
          args: { from: string; value: bigint };
        };
        return {
          txHash: log.transactionHash,
          from: log.args.from,
          amount: parseFloat(formatUnits(log.args.value, 6)).toFixed(3),
          blockNumber: log.blockNumber,
          timestamp: blockTimestamps[log.blockNumber] ?? null,
        };
      });

      // Keep only today's transactions
      const todayTxs = allTxs
        .filter((tx) => tx.timestamp !== null && tx.timestamp >= todayStartMs)
        .reverse(); // newest first

      setChainTxs(todayTxs);

      const todayRevenue = todayTxs.reduce((s, t) => s + parseFloat(t.amount), 0);
      setSummary({
        totalOrders: todayTxs.length,
        totalRevenue: todayRevenue,
        confirmedOrders: todayTxs.length,
        confirmedRevenue: todayRevenue,
        pendingOrders: 0,
        failedOrders: 0,
      });
    } catch (err: unknown) {
      setTxError(err instanceof Error ? err.message : "Failed to load transactions.");
    } finally {
      setLoadingTxs(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) loadChainTransactions();
  }, [isAuthenticated, loadChainTransactions]);

  // ── Admin sign-in ───────────────────────────────────────────────────────────

  const handleSignIn = useCallback(async () => {
    setAuthError("");
    if (!MERCHANT_ADDRESS || MERCHANT_ADDRESS === "0xYourMerchantWalletAddressHere") {
      setAuthError("Merchant address not configured.");
      return;
    }
    if (!account) { await connect(); return; }

    setIsSigning(true);
    try {
      const timestamp = new Date().toISOString();
      const message = `Sign to access Block Brew Admin Panel\nTimestamp: ${timestamp}`;
      const { signature, address } = await signMessage(message);
      const recovered = verifyMessage(message, signature);
      if (recovered.toLowerCase() !== MERCHANT_ADDRESS.toLowerCase()) {
        setAuthError(
          `Access denied. Connected wallet does not match the merchant address.`
        );
        return;
      }
      void address;
      saveAuth();
      setIsAuthenticated(true);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Signing failed.");
    } finally {
      setIsSigning(false);
    }
  }, [account, connect, signMessage]);

  const handleLogout = () => {
    clearAuth();
    disconnect();
    setIsAuthenticated(false);
  };

  // ── Login page ──────────────────────────────────────────────────────────────

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-coffee-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 space-y-6">
          <div className="text-center">
            <span className="text-5xl">☕</span>
            <h1 className="font-serif font-bold text-2xl text-coffee-900 mt-3">Admin Dashboard</h1>
            <p className="text-coffee-500 text-sm mt-1">Block Brew · Sales & Orders</p>
          </div>
          <div className="bg-coffee-50 rounded-xl p-4 text-sm text-coffee-700 space-y-1">
            <p className="font-semibold">How to log in:</p>
            <ol className="list-decimal list-inside space-y-1 text-coffee-600">
              <li>Connect your <strong>merchant wallet</strong> with MetaMask</li>
              <li>Sign the authentication message</li>
              <li>Access is granted if your wallet matches the merchant address</li>
            </ol>
          </div>
          {(authError || error) && (
            <div data-testid="admin-auth-error" className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">
              {authError || error}
            </div>
          )}
          <button
            data-testid="admin-signin-btn"
            onClick={handleSignIn}
            disabled={isConnecting || isSigning}
            className="w-full bg-coffee-700 hover:bg-coffee-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {(isConnecting || isSigning) && (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {isConnecting ? "Connecting…" : isSigning ? "Sign in MetaMask…" : !account ? "Connect Merchant Wallet" : "Sign to Authenticate"}
          </button>
          {account && (
            <p className="text-center text-xs text-coffee-400">
              Connected: {account.slice(0, 8)}…{account.slice(-6)}
            </p>
          )}
          <div className="text-center">
            <Link href="/" className="text-coffee-400 hover:text-coffee-700 text-sm underline">← Back to Shop</Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Dashboard ───────────────────────────────────────────────────────────────

  const totalRevenue = summary?.confirmedRevenue ?? 0;

  return (
    <div data-testid="admin-dashboard" className="min-h-screen bg-coffee-50">
      {/* Header */}
      <header className="bg-coffee-900 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">☕</span>
          <div>
            <h1 className="font-serif font-bold text-lg leading-none">Block Brew Admin</h1>
            <p className="text-coffee-400 text-xs">{account?.slice(0, 8)}…{account?.slice(-6)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button data-testid="admin-refresh-btn" onClick={loadChainTransactions} disabled={loadingTxs}
            className="text-coffee-300 hover:text-white text-sm transition-colors disabled:opacity-50">
            {loadingTxs ? "Loading…" : "↻ Refresh"}
          </button>
          <button data-testid="admin-logout-btn" onClick={handleLogout}
            className="bg-coffee-700 hover:bg-coffee-600 text-white text-sm px-4 py-2 rounded-full transition-colors">
            Log Out
          </button>
          <Link href="/" className="text-coffee-400 hover:text-white text-sm">← Shop</Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Summary cards */}
        {summary && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-coffee-800 font-serif font-bold text-xl">Today&apos;s Sales</h2>
              <span className="text-coffee-400 text-sm">
                {new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div data-testid="admin-card-total-transactions"><SummaryCard label="Transactions Today" value={String(summary.totalOrders)} sub="on-chain confirmed" accent="coffee" /></div>
              <div data-testid="admin-card-total-revenue"><SummaryCard label="Revenue Today" value={totalRevenue.toFixed(3)} sub={TOKEN_SYMBOL} accent="green" /></div>
              <div data-testid="admin-card-merchant-wallet"><SummaryCard label="Merchant Wallet" value={`${MERCHANT_ADDRESS.slice(0, 6)}…${MERCHANT_ADDRESS.slice(-4)}`} sub={NETWORK_NAME} accent="coffee" /></div>
            </div>
          </section>
        )}

        {/* Info bar */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-4 text-sm text-blue-800 flex flex-wrap gap-4">
          <span>Network: <strong>{NETWORK_NAME}</strong></span>
          <span>Token: <strong>{TOKEN_SYMBOL}</strong></span>
          <span>Merchant: <strong className="font-mono text-xs">{MERCHANT_ADDRESS}</strong></span>
        </div>

        {/* On-chain transactions */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-coffee-800 font-serif font-bold text-xl">
              Today&apos;s Transactions ({chainTxs.length})
            </h2>
            {loadingTxs && (
              <div className="flex items-center gap-2 text-coffee-500 text-sm">
                <span className="w-4 h-4 border-2 border-coffee-400 border-t-transparent rounded-full animate-spin" />
                Loading from blockchain…
              </div>
            )}
          </div>

          {txError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm mb-4">
              {txError}
            </div>
          )}

          {!loadingTxs && chainTxs.length === 0 && !txError && (
            <div className="bg-white rounded-xl p-10 text-center text-coffee-400">
              <p className="text-4xl mb-3">📋</p>
              <p>No transactions received today.</p>
              <p className="text-xs mt-1">Transactions from previous days are not shown.</p>
            </div>
          )}

          <div className="space-y-3">
            {chainTxs.map((tx, i) => (
              <div key={tx.txHash} className="bg-white rounded-xl shadow-sm px-5 py-4 flex flex-wrap items-center gap-4">
                {/* Index */}
                <span className="text-coffee-400 text-xs w-6">#{chainTxs.length - i}</span>

                {/* Status badge */}
                <span className="bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                  Confirmed
                </span>

                {/* Date */}
                <span className="text-coffee-600 text-sm">
                  {tx.timestamp
                    ? new Date(tx.timestamp).toLocaleString()
                    : `Block ${tx.blockNumber}`}
                </span>

                {/* From */}
                <span className="text-coffee-500 font-mono text-xs">
                  From: {tx.from.slice(0, 8)}…{tx.from.slice(-6)}
                </span>

                {/* Amount */}
                <span className="ml-auto font-bold text-coffee-900">
                  {tx.amount}{" "}
                  <span className="text-coffee-400 font-normal text-sm">{TOKEN_SYMBOL}</span>
                </span>

                {/* Explorer link */}
                <a
                  href={getTxUrl(tx.txHash, REQUIRED_CHAIN_ID)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:text-blue-700 text-xs underline"
                >
                  View ↗
                </a>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryCard({ label, value, sub, accent }: {
  label: string; value: string; sub: string; accent: "coffee" | "green" | "amber";
}) {
  const border = { coffee: "border-coffee-300", green: "border-green-300", amber: "border-amber-300" }[accent];
  return (
    <div className={`bg-white rounded-xl p-5 border-l-4 ${border} shadow-sm`}>
      <p className="text-coffee-500 text-xs uppercase tracking-wide">{label}</p>
      <p className="text-coffee-900 font-bold text-2xl mt-1 break-all">{value}</p>
      <p className="text-coffee-400 text-xs mt-0.5">{sub}</p>
    </div>
  );
}
