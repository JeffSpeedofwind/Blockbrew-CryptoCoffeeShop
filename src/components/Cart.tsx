"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useWallet } from "@/context/WalletContext";
import CheckoutModal from "./CheckoutModal";

export default function Cart() {
  const { items, removeItem, updateQuantity, total, itemCount, isOpen, closeCart } = useCart();
  const { tokenSymbol } = useWallet();
  const [showCheckout, setShowCheckout] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Close on backdrop click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (e.target === overlayRef.current) closeCart();
    }
    window.addEventListener("mousedown", handleClick);
    return () => window.removeEventListener("mousedown", handleClick);
  }, [closeCart]);

  // Prevent body scroll when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  if (!isOpen && !showCheckout) return null;

  return (
    <>
      {/* Overlay */}
      <div
        ref={overlayRef}
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
      />

      {/* Drawer */}
      <aside data-testid="cart-drawer" className="fixed top-0 right-0 h-full w-full sm:w-96 bg-white z-50 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-coffee-100">
          <h2 className="text-coffee-900 font-serif font-bold text-xl">
            Your Order
          </h2>
          <button
            data-testid="cart-close-btn"
            onClick={closeCart}
            className="text-coffee-500 hover:text-coffee-900 transition-colors"
            aria-label="Close cart"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div data-testid="cart-empty" className="flex flex-col items-center justify-center h-full gap-4 text-coffee-400">
              <span className="text-6xl">🛒</span>
              <p className="text-center text-sm">
                Your cart is empty.<br />Browse our menu and add something!
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product.id}
                data-testid="cart-item"
                className="flex items-center gap-3 bg-coffee-50 rounded-xl p-3"
              >
                {/* Emoji icon */}
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl flex-shrink-0"
                  style={{ backgroundColor: item.product.bgColor }}
                >
                  {item.product.emoji}
                </div>

                {/* Name + price */}
                <div className="flex-1 min-w-0">
                  <p className="text-coffee-900 font-semibold text-sm truncate">
                    {item.product.name}
                  </p>
                  <p className="text-coffee-500 text-xs">
                    ${item.product.price.toFixed(2)} each
                  </p>
                </div>

                {/* Quantity controls */}
                <div className="flex items-center gap-1">
                  <button
                    data-testid="cart-item-decrease"
                    onClick={() =>
                      updateQuantity(item.product.id, item.quantity - 1)
                    }
                    className="w-7 h-7 rounded-full bg-white border border-coffee-200 text-coffee-700 hover:bg-coffee-100 flex items-center justify-center text-sm font-bold"
                  >
                    −
                  </button>
                  <span data-testid="cart-item-qty" className="w-6 text-center text-sm font-semibold text-coffee-900">
                    {item.quantity}
                  </span>
                  <button
                    data-testid="cart-item-increase"
                    onClick={() =>
                      updateQuantity(item.product.id, item.quantity + 1)
                    }
                    className="w-7 h-7 rounded-full bg-white border border-coffee-200 text-coffee-700 hover:bg-coffee-100 flex items-center justify-center text-sm font-bold"
                  >
                    +
                  </button>
                </div>

                {/* Line total */}
                <p className="text-coffee-800 font-bold text-sm w-14 text-right">
                  ${(item.product.price * item.quantity).toFixed(2)}
                </p>

                {/* Remove */}
                <button
                  data-testid="cart-item-remove"
                  onClick={() => removeItem(item.product.id)}
                  className="text-coffee-300 hover:text-red-400 transition-colors ml-1"
                  aria-label="Remove item"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-coffee-100 space-y-4">
            {/* Totals */}
            <div className="space-y-1">
              <div className="flex justify-between text-coffee-600 text-sm">
                <span>{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div data-testid="cart-total" className="flex justify-between text-coffee-900 font-bold text-lg">
                <span>Total</span>
                <span>
                  {total.toFixed(2)}{" "}
                  <span className="text-coffee-500 font-medium text-base">
                    {tokenSymbol}
                  </span>
                </span>
              </div>
              <p className="text-coffee-400 text-xs">
                1 {tokenSymbol} = 1 USD · Gas fees paid separately
              </p>
            </div>

            <button
              data-testid="proceed-to-payment-btn"
              onClick={() => {
                closeCart();
                setShowCheckout(true);
              }}
              className="w-full bg-coffee-700 hover:bg-coffee-600 text-white font-bold py-3 rounded-xl transition-colors"
            >
              Proceed to Payment
            </button>
          </div>
        )}
      </aside>

      {/* Checkout modal */}
      {showCheckout && (
        <CheckoutModal onClose={() => setShowCheckout(false)} />
      )}
    </>
  );
}
