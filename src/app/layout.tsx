import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/context/WalletContext";
import { CartProvider } from "@/context/CartContext";

export const metadata: Metadata = {
  title: "Block Brew – Crypto Coffee Shop",
  description: "Premium coffee paid with USDT on the blockchain.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <CartProvider>{children}</CartProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
