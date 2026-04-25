export const S = {
  // Header
  headerLogo:         '[data-testid="header-logo"]',
  cartButton:         '[data-testid="cart-button"]',
  cartBadge:          '[data-testid="cart-badge"]',
  connectWalletBtn:   '[data-testid="connect-wallet-btn"]',
  tokenBalance:       '[data-testid="token-balance"]',
  disconnectBtn:      '[data-testid="disconnect-btn"]',
  networkWarning:     '[data-testid="network-warning-banner"]',
  switchNetworkBtn:   '[data-testid="switch-network-btn"]',

  // Shop page
  heroSection:        '[data-testid="hero-section"]',
  categoryFilters:    '[data-testid="category-filters"]',
  productGrid:        '[data-testid="product-grid"]',
  productCard:        '[data-testid="product-card"]',
  productName:        '[data-testid="product-name"]',
  productPrice:       '[data-testid="product-price"]',
  addToCartBtn:       '[data-testid="add-to-cart-btn"]',
  qtyDecrease:        '[data-testid="qty-decrease-btn"]',
  qtyIncrease:        '[data-testid="qty-increase-btn"]',
  qtyDisplay:         '[data-testid="qty-display"]',

  categoryBtn: (key: string) => `[data-testid="category-btn-${key}"]`,

  // Cart drawer
  cartDrawer:         '[data-testid="cart-drawer"]',
  cartCloseBtn:       '[data-testid="cart-close-btn"]',
  cartItem:           '[data-testid="cart-item"]',
  cartItemQty:        '[data-testid="cart-item-qty"]',
  cartItemIncrease:   '[data-testid="cart-item-increase"]',
  cartItemDecrease:   '[data-testid="cart-item-decrease"]',
  cartItemRemove:     '[data-testid="cart-item-remove"]',
  cartTotal:          '[data-testid="cart-total"]',
  proceedToPayment:   '[data-testid="proceed-to-payment-btn"]',
  cartEmpty:          '[data-testid="cart-empty"]',

  // Checkout modal
  checkoutModal:      '[data-testid="checkout-modal"]',
  checkoutReview:     '[data-testid="checkout-review"]',
  checkoutPaying:     '[data-testid="checkout-paying"]',
  checkoutSuccess:    '[data-testid="checkout-success"]',
  checkoutError:      '[data-testid="checkout-error"]',
  checkoutPayBtn:     '[data-testid="checkout-pay-btn"]',
  checkoutCancelBtn:  '[data-testid="checkout-cancel-btn"]',
  checkoutTxLink:     '[data-testid="checkout-tx-link"]',
  checkoutDoneBtn:    '[data-testid="checkout-done-btn"]',
  checkoutRetryBtn:   '[data-testid="checkout-retry-btn"]',
  checkoutErrorMsg:   '[data-testid="checkout-error-msg"]',
  checkoutNoWallet:   '[data-testid="checkout-no-wallet-warning"]',

  // Admin page
  adminSigninBtn:     '[data-testid="admin-signin-btn"]',
  adminAuthError:     '[data-testid="admin-auth-error"]',
  adminDashboard:     '[data-testid="admin-dashboard"]',
  adminLogoutBtn:     '[data-testid="admin-logout-btn"]',
  adminTotalTx:       '[data-testid="admin-card-total-transactions"]',
  adminTotalRev:      '[data-testid="admin-card-total-revenue"]',
  adminMerchantCard:  '[data-testid="admin-card-merchant-wallet"]',
  adminRefreshBtn:    '[data-testid="admin-refresh-btn"]',
} as const;
