"use client";

import { useCart } from "@/context/CartContext";
import type { Product } from "@/types";

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const { items, addItem, updateQuantity } = useCart();
  const cartItem = items.find((i) => i.product.id === product.id);
  const quantity = cartItem?.quantity ?? 0;

  return (
    <div data-testid="product-card" className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col">
      {/* Product image / emoji banner */}
      <div
        className="h-36 flex items-center justify-center text-6xl"
        style={{ backgroundColor: product.bgColor }}
      >
        {product.emoji}
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 data-testid="product-name" className="font-semibold text-coffee-900 leading-snug">
            {product.name}
          </h3>
          <span data-testid="product-price" className="text-coffee-700 font-bold text-sm whitespace-nowrap">
            ${product.price.toFixed(2)}
          </span>
        </div>
        <p className="text-coffee-600 text-xs leading-relaxed flex-1">
          {product.description}
        </p>

        {/* Category badge */}
        <span
          className={`self-start text-xs px-2 py-0.5 rounded-full font-medium capitalize
            ${product.category === "hot"     ? "bg-orange-100 text-orange-700" : ""}
            ${product.category === "cold"    ? "bg-blue-100 text-blue-700"   : ""}
            ${product.category === "special" ? "bg-purple-100 text-purple-700" : ""}
            ${product.category === "food"    ? "bg-green-100 text-green-700" : ""}
          `}
        >
          {product.category}
        </span>

        {/* Add / quantity controls */}
        {quantity === 0 ? (
          <button
            data-testid="add-to-cart-btn"
            onClick={() => addItem(product)}
            className="mt-1 w-full bg-coffee-700 hover:bg-coffee-600 text-white text-sm font-semibold py-2 rounded-xl transition-colors"
          >
            Add to Cart
          </button>
        ) : (
          <div className="mt-1 flex items-center justify-between bg-coffee-50 rounded-xl border border-coffee-200">
            <button
              data-testid="qty-decrease-btn"
              onClick={() => updateQuantity(product.id, quantity - 1)}
              className="w-10 h-10 flex items-center justify-center text-coffee-700 hover:text-coffee-900 text-lg font-bold transition-colors"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span data-testid="qty-display" className="text-coffee-900 font-semibold text-sm">
              {quantity}
            </span>
            <button
              data-testid="qty-increase-btn"
              onClick={() => addItem(product)}
              className="w-10 h-10 flex items-center justify-center text-coffee-700 hover:text-coffee-900 text-lg font-bold transition-colors"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
