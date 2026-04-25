# Product Requirements Document
## Block Brew – Blockchain Coffee Shop

**Version:** 1.0  
**Date:** April 2026  
**Status:** Live

---

## 1. Overview

Block Brew is an online coffee shop where customers pay using cryptocurrency (aBasSepUSDT) through their MetaMask wallet. All payments are recorded on the Base Sepolia blockchain. The shop owner has a private admin dashboard that shows real-time sales data pulled directly from the blockchain.

---

## 2. Goals

- Allow customers to browse and order coffee online
- Accept crypto payments via MetaMask with no traditional payment gateway
- Give the admin transparent, tamper-proof sales data from the blockchain
- Keep the system simple — no backend server required

---

## 3. Users

| User | Description |
|---|---|
| **Customer** | Anyone who visits the site and wants to buy coffee using crypto |
| **Admin** | The shop owner who can view sales and revenue |

---

## 4. Features

### 4.1 Shop Page

- Display 10 menu items: espresso, latte, cappuccino, americano, cold brew, iced latte, matcha latte, caramel macchiato, butter croissant, avocado toast
- Filter items by category: All, Hot Drinks, Cold Drinks, Specials, Food
- Each item shows: name, price (in USD = USDT), description, category badge
- Add to cart button with quantity controls on each card

### 4.2 Wallet Connection

- "Connect MetaMask" button in the header
- After connecting, header shows the customer's token balance and symbol (e.g. `5000.001 aBasSepUSDT`)
- If connected to the wrong network, a yellow banner appears with a "Switch Network" button that automatically switches MetaMask to Base Sepolia Testnet
- Manual network instructions also shown as fallback

### 4.3 Shopping Cart

- Slide-out drawer showing all added items
- Adjust quantities or remove items
- Shows subtotal and total in aBasSepUSDT
- "Proceed to Payment" button opens the checkout

### 4.4 Checkout & Payment

- Order summary with all items and total
- Shows customer's wallet address and current token balance
- Warns if balance is insufficient
- Payment sends aBasSepUSDT directly to the merchant wallet via `ERC-20 transfer()`
- MetaMask popup asks the customer to confirm
- Success screen shows "View your transaction ↗" link to the block explorer
- Failed transactions are recorded but do not count as revenue

### 4.5 Admin Dashboard (`/admin`)

- **Login:** Admin connects their MetaMask wallet and signs an authentication message. Access is granted only if the wallet matches the merchant address
- **Session:** Login stays valid for 1 hour
- **Today's Summary Cards:**
  - Transactions Today (count)
  - Revenue Today (aBasSepUSDT total)
  - Merchant Wallet (short address)
- **Transaction List:** All payments received today, pulled live from the blockchain
  - Shows: time, from wallet, amount, "View ↗" link to block explorer
  - Only today's transactions are shown (midnight to now)
- **Refresh button** to reload latest transactions

---

## 5. Technical Configuration

| Setting | Value |
|---|---|
| Payment Token | aBasSepUSDT |
| Token Contract | `0xcE3CAae5Ed17A7AafCEEbc897DE843fA6CC0c018` |
| Network | Base Sepolia Testnet |
| Chain ID | 84532 |
| Merchant Wallet | `0xc1AA380fE8dD314A132cc491E2A45Ad9B21Ac569` |
| Block Explorer | sepolia.basescan.org |

---

## 6. Pages

| Path | Description |
|---|---|
| `/` | Main shop — menu, cart, checkout |
| `/admin` | Admin dashboard — login and sales view |

---

## 7. Live Site

**URL:** [https://blockbrew-coffee-shop.surge.sh](https://blockbrew-coffee-shop.surge.sh)

> Always use `https://` — MetaMask requires a secure connection.

---

## 8. How to Update & Redeploy

1. Make changes to the code
2. Run `npx next build` in the project folder
3. Run `surge out blockbrew-coffee-shop.surge.sh`

To change the merchant wallet or token, update `.env.local` and rebuild.

---

## 9. Known Limitations

- Order history is stored in the browser's localStorage — only visible on the device where the order was placed
- Admin dashboard reads live from the blockchain (Base Sepolia RPC) — requires internet connection
- Only today's transactions are shown in the admin view
- No email notifications or order management system
