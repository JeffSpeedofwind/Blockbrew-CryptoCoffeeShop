"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { useWallet } from "@/context/WalletContext";
import { saveOrder, generateOrderId } from "@/lib/store";
import { getTxUrl, REQUIRED_CHAIN_ID } from "@/lib/contracts";

type Step = "review" | "paying" | "success" | "error";

interface Props {
  onClose: () => void;
}

export default function CheckoutModal({ onClose }: Props) {
  const { items, total, clearCart } = useCart();
  const { account, tokenBalance, tokenSymbol, chainId, connect, isConnecting, payWithToken } = useWallet();

  const networkLabel: Record<number, string> = {
    1: "Ethereum Mainnet", 137: "Polygon", 42161: "Arbitrum One",
    10: "Optimism", 56: "BNB Chain", 11155111: "Sepolia Testnet", 84532: "Base Sepolia",
  };
  const networkName = chainId ? (networkLabel[chainId] ?? `Chain ${chainId}`) : "—";

  const [step, setStep] = useState<Step>("review");
  const [txHash, setTxHash] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handlePay = async () => {
    if (!account) {
      await connect();
      return;
    }

    setStep("paying");
    setErrorMsg("");

    const orderId = generateOrderId();

    try {
      const hash = await payWithToken(total);
      setTxHash(hash);

      // Persist the order locally
      saveOrder({
        id: orderId,
        items,
        subtotal: total,
        walletAddress: account,
        txHash: hash,
        network: networkName,
        chainId: chainId ?? REQUIRED_CHAIN_ID,
        tokenSymbol: tokenSymbol,
        timestamp: Date.now(),
        status: "confirmed",
      });

      clearCart();
      setStep("success");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Transaction failed. Please try again.";

      // Save as failed order
      if (account) {
        saveOrder({
          id: orderId,
          items,
          subtotal: total,
          walletAddress: account,
          txHash: "",
          network: networkName,
          chainId: chainId ?? REQUIRED_CHAIN_ID,
          tokenSymbol: tokenSymbol,
          timestamp: Date.now(),
          status: "failed",
        });
      }

      setErrorMsg(msg);
      setStep("error");
    }
  };

  const explorerUrl = txHash ? getTxUrl(txHash, REQUIRED_CHAIN_ID) : "";

  return (
    <div data-testid="checkout-modal" className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* ── Review step ─────────────────────────────────────────── */}
        {step === "review" && (
          <div data-testid="checkout-review">
            <div className="bg-coffee-900 px-6 py-5">
              <h2 className="text-white font-serif font-bold text-2xl">
                Confirm Order
              </h2>
              <p className="text-coffee-300 text-sm mt-1">
                Payment via {tokenSymbol} on {networkName}
              </p>
            </div>

            <div className="p-6 space-y-4">
              {/* Order summary */}
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-coffee-700">
                      {item.product.name}{" "}
                      <span className="text-coffee-400">× {item.quantity}</span>
                    </span>
                    <span className="text-coffee-900 font-medium">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-coffee-100 pt-3 flex justify-between font-bold text-coffee-900">
                <span>Total</span>
                <span>
                  {total.toFixed(2)}{" "}
                  <span className="text-coffee-500 font-normal">{tokenSymbol}</span>
                </span>
              </div>

              {/* Wallet status */}
              {account ? (
                <div className="bg-coffee-50 rounded-xl p-3 space-y-1">
                  <div className="flex justify-between text-xs text-coffee-600">
                    <span>Your Wallet</span>
                    <span className="font-mono">
                      {account.slice(0, 8)}…{account.slice(-6)}
                    </span>
                  </div>
<div className="flex justify-between text-xs text-coffee-600">
                    <span>{tokenSymbol} Balance</span>
                    <span className="font-semibold">
                      {tokenBalance ?? "—"} {tokenSymbol}
                    </span>
                  </div>
                  {tokenBalance !== null &&
                    parseFloat(tokenBalance) < total && (
                      <p className="text-red-500 text-xs font-medium pt-1">
                        Insufficient {tokenSymbol} balance.
                      </p>
                    )}
                </div>
              ) : (
                <div data-testid="checkout-no-wallet-warning" className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-700 text-sm">
                  Connect your MetaMask wallet to pay.
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  data-testid="checkout-cancel-btn"
                  onClick={onClose}
                  className="flex-1 border border-coffee-200 text-coffee-700 font-semibold py-3 rounded-xl hover:bg-coffee-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  data-testid="checkout-pay-btn"
                  onClick={handlePay}
                  disabled={
                    isConnecting ||
                    (!!account &&
                      tokenBalance !== null &&
                      parseFloat(tokenBalance) < total)
                  }
                  className="flex-1 bg-coffee-700 hover:bg-coffee-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
                >
                  {!account
                    ? isConnecting
                      ? "Connecting…"
                      : "Connect Wallet"
                    : `Pay ${total.toFixed(2)} ${tokenSymbol}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Paying step ─────────────────────────────────────────── */}
        {step === "paying" && (
          <div data-testid="checkout-paying" className="p-10 flex flex-col items-center gap-5 text-center">
            <div className="w-16 h-16 border-4 border-coffee-200 border-t-coffee-700 rounded-full animate-spin" />
            <div>
              <h3 className="text-coffee-900 font-bold text-xl">
                Awaiting Confirmation
              </h3>
              <p className="text-coffee-500 text-sm mt-2">
                Please confirm the transaction in MetaMask.
                <br />
                Do not close this window.
              </p>
            </div>
          </div>
        )}

        {/* ── Success step ────────────────────────────────────────── */}
        {step === "success" && (
          <div data-testid="checkout-success" className="p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-4xl">
              ✅
            </div>
            <div>
              <h3 className="text-coffee-900 font-bold text-xl">
                Payment Confirmed!
              </h3>
              <p className="text-coffee-500 text-sm mt-2">
                Your order has been placed. We&apos;ll have it ready shortly!
              </p>
            </div>

            {explorerUrl && (
              <a
                data-testid="checkout-tx-link"
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-coffee-500 hover:text-coffee-700 text-sm underline underline-offset-2"
              >
                View your transaction ↗
              </a>
            )}

            <button
              data-testid="checkout-done-btn"
              onClick={onClose}
              className="w-full bg-coffee-700 hover:bg-coffee-600 text-white font-bold py-3 rounded-xl transition-colors"
            >
              Done – Back to Menu
            </button>
          </div>
        )}

        {/* ── Error step ──────────────────────────────────────────── */}
        {step === "error" && (
          <div data-testid="checkout-error" className="p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center text-4xl">
              ❌
            </div>
            <div>
              <h3 className="text-coffee-900 font-bold text-xl">
                Payment Failed
              </h3>
              <p data-testid="checkout-error-msg" className="text-coffee-500 text-sm mt-2 max-w-xs break-words">
                {errorMsg}
              </p>
            </div>
            <div className="flex gap-3 w-full">
              <button
                data-testid="checkout-cancel-btn"
                onClick={onClose}
                className="flex-1 border border-coffee-200 text-coffee-700 font-semibold py-3 rounded-xl hover:bg-coffee-50 transition-colors"
              >
                Cancel
              </button>
              <button
                data-testid="checkout-retry-btn"
                onClick={() => setStep("review")}
                className="flex-1 bg-coffee-700 hover:bg-coffee-600 text-white font-bold py-3 rounded-xl transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
