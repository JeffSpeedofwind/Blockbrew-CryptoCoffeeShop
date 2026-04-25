/**
 * Simple localStorage-backed order store.
 * In a production app this would be a backend database.
 */

import type { Order } from "@/types";

const ORDERS_KEY = "coffee_shop_orders";

export function saveOrder(order: Order): void {
  if (typeof window === "undefined") return;
  const orders = getAllOrders();
  orders.unshift(order); // newest first
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function getAllOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

export function updateOrderStatus(
  id: string,
  status: Order["status"]
): void {
  if (typeof window === "undefined") return;
  const orders = getAllOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx !== -1) {
    orders[idx].status = status;
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }
}

export function generateOrderId(): string {
  return `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

// ─── Admin summary helpers ────────────────────────────────────────────────────

export interface SalesSummary {
  totalOrders: number;
  totalRevenue: number;     // USDT
  confirmedOrders: number;
  confirmedRevenue: number; // USDT
  pendingOrders: number;
  failedOrders: number;
}

export function getSalesSummary(): SalesSummary {
  const orders = getAllOrders();
  return orders.reduce<SalesSummary>(
    (acc, o) => {
      acc.totalOrders++;
      if (o.status === "confirmed") {
        acc.confirmedOrders++;
        acc.confirmedRevenue += o.subtotal;
        acc.totalRevenue += o.subtotal; // only confirmed orders count as revenue
      } else if (o.status === "pending") {
        acc.pendingOrders++;
      } else {
        acc.failedOrders++;
      }
      return acc;
    },
    {
      totalOrders: 0,
      totalRevenue: 0,
      confirmedOrders: 0,
      confirmedRevenue: 0,
      pendingOrders: 0,
      failedOrders: 0,
    }
  );
}
