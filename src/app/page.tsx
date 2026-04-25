"use client";

import { useState } from "react";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import Cart from "@/components/Cart";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import { useWallet } from "@/context/WalletContext";
import { TOKEN_SYMBOL, NETWORK_NAME } from "@/lib/contracts";

export default function ShopPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const { error, chainId } = useWallet();

  // Show friendly network name based on connected chain
  const networkLabel: Record<number, string> = {
    1:        "Ethereum Mainnet",
    137:      "Polygon",
    42161:    "Arbitrum One",
    10:       "Optimism",
    56:       "BNB Chain",
    11155111: "Sepolia Testnet",
    84532:    "Base Sepolia Testnet",
  };
  const currentNetwork = chainId ? (networkLabel[chainId] ?? `Chain ${chainId}`) : NETWORK_NAME;

  const filtered =
    activeCategory === "all"
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.category === activeCategory);

  return (
    <>
      <Header />

      {/* Wallet error banner */}
      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3 text-center text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Hero */}
      <section data-testid="hero-section" className="bg-coffee-900 text-white py-14 px-4 text-center">
        <p className="text-coffee-300 text-sm font-semibold uppercase tracking-widest mb-3">
          Powered by Blockchain
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mb-4">
          Block Brew Coffee
        </h1>
        <p className="text-coffee-300 text-lg max-w-xl mx-auto mb-8">
          Exceptional coffee, seamlessly paid with{" "}
          <span className="text-coffee-200 font-semibold">{TOKEN_SYMBOL}</span>{" "}
          on the {currentNetwork}.
        </p>

        {/* Trust badges */}
        <div className="flex flex-wrap justify-center gap-6 text-coffee-400 text-sm">
          <span className="flex items-center gap-1.5">
            <span className="text-green-400">✓</span> MetaMask Payments
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-green-400">✓</span> {TOKEN_SYMBOL} Accepted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-green-400">✓</span> On-Chain Receipt
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-green-400">✓</span> Aave-Compatible
          </span>
        </div>
      </section>

      {/* Network note */}
      <div className="bg-coffee-800 text-coffee-200 py-2 px-4 text-center text-xs">
        Network: <span className="font-semibold text-coffee-100">{currentNetwork}</span>
        {" · "}
        Token: <span className="font-semibold text-coffee-100">{TOKEN_SYMBOL}</span>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Category filter */}
        <div data-testid="category-filters" className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              data-testid={`category-btn-${cat.key}`}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors
                ${
                  activeCategory === cat.key
                    ? "bg-coffee-700 text-white"
                    : "bg-white text-coffee-700 border border-coffee-200 hover:border-coffee-400"
                }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product grid */}
        <div data-testid="product-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-coffee-900 text-coffee-400 text-center text-xs py-6 mt-10">
        <p>
          Block Brew &copy; {new Date().getFullYear()} · Payments processed on-chain ·{" "}
          <a href="/admin" className="text-coffee-300 hover:text-white underline">
            Admin
          </a>
        </p>
      </footer>

      {/* Cart drawer */}
      <Cart />
    </>
  );
}
