"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useWallet } from "@/context/WalletContext";

export default function Header() {
  const { itemCount, openCart } = useCart();
  const { account, tokenBalance, tokenSymbol, chainId, connect, disconnect, switchNetwork, isConnecting, error: walletError } = useWallet();
  const REQUIRED = 84532; // Base Sepolia
  const onWrongNetwork = account !== null && chainId !== null && chainId !== REQUIRED;

  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState("");

  const handleSwitchNetwork = async () => {
    setSwitching(true);
    setSwitchError("");
    try {
      await switchNetwork();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to switch network.";
      setSwitchError(msg);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-coffee-900 shadow-lg">

      {/* Wrong network banner */}
      {onWrongNetwork && (
        <div data-testid="network-warning-banner" className="bg-amber-500 text-amber-950 text-xs text-center py-2 px-4 flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span>⚠ Wrong network — please switch to <strong>Base Sepolia Testnet</strong> (Chain ID: 84532)</span>
            <button
              data-testid="switch-network-btn"
              onClick={handleSwitchNetwork}
              disabled={switching}
              className="bg-amber-900 text-amber-100 px-3 py-1 rounded-full text-xs font-bold hover:bg-amber-800 disabled:opacity-60 transition-colors flex items-center gap-1"
            >
              {switching && (
                <span className="w-3 h-3 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />
              )}
              {switching ? "Switching…" : "Switch Network"}
            </button>
          </div>
          {(switchError || walletError) && (
            <p className="text-red-900 text-xs font-medium">
              {switchError || walletError}
            </p>
          )}
          {/* Always show manual fallback */}
          <p className="text-amber-800 text-xs">
            Or switch manually in MetaMask: Settings → Networks → Base Sepolia (RPC: sepolia.base.org, Chain ID: 84532)
          </p>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link data-testid="header-logo" href="/" className="flex items-center gap-2 group">
            <span className="text-2xl">☕</span>
            <div>
              <p className="text-coffee-100 font-serif font-bold text-lg leading-none">
                Block Brew
              </p>
              <p className="text-coffee-400 text-xs leading-none">
                Pay with crypto
              </p>
            </div>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Cart button */}
            <button
              data-testid="cart-button"
              onClick={openCart}
              className="relative p-2 text-coffee-200 hover:text-white transition-colors"
              aria-label="Open cart"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {itemCount > 0 && (
                <span data-testid="cart-badge" className="absolute -top-1 -right-1 bg-coffee-400 text-coffee-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {itemCount > 9 ? "9+" : itemCount}
                </span>
              )}
            </button>

            {/* Wallet */}
            {account ? (
              <div className="flex items-center gap-2">
                <span data-testid="token-balance" className="hidden sm:flex items-center gap-1.5 bg-coffee-800 text-coffee-200 text-sm px-3 py-1.5 rounded-full border border-coffee-700">
                  <span className="w-2 h-2 rounded-full bg-green-400 inline-block flex-shrink-0" />
                  {tokenBalance === null ? (
                    <span className="w-3 h-3 border-2 border-coffee-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span className="font-semibold text-white">{tokenBalance}</span>
                  )}
                  <span className="text-coffee-400">{tokenSymbol}</span>
                </span>
                <button
                  data-testid="disconnect-btn"
                  onClick={disconnect}
                  className="text-coffee-400 hover:text-coffee-200 text-sm transition-colors px-2"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                data-testid="connect-wallet-btn"
                onClick={connect}
                disabled={isConnecting}
                className="flex items-center gap-2 bg-coffee-500 hover:bg-coffee-400 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-full transition-colors"
              >
                {isConnecting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Connecting…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21 18v1a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v1m-7 4H3m4-4l-4 4 4 4"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                    Connect MetaMask
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
