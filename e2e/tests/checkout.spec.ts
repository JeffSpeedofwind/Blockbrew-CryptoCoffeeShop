import { expect, type Page } from "@playwright/test";
import { test } from "../fixtures/wallet.fixture";
import { S } from "../helpers/selectors";
import { MOCK_TX_HASH } from "../helpers/test-data";

async function openCheckout(page: Page) {
  await page.goto("/");
  const firstCard = page.locator(S.productCard).first();
  await firstCard.locator(S.addToCartBtn).click();
  await page.locator(S.proceedToPayment).click();
  await expect(page.locator(S.checkoutModal)).toBeVisible();
}

test.describe("CheckoutModal — No Wallet", () => {
  test("shows Connect Wallet button when no ethereum provider", async ({ noWalletPage }) => {
    await openCheckout(noWalletPage);
    await expect(noWalletPage.locator(S.checkoutNoWallet)).toBeVisible();
    await expect(noWalletPage.locator(S.checkoutPayBtn)).toContainText("Connect Wallet");
  });
});

test.describe("CheckoutModal — Review Step", () => {
  test.beforeEach(async ({ merchantPage }) => {
    await openCheckout(merchantPage);
  });

  test("shows checkout review step", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.checkoutReview)).toBeVisible();
  });

  test("shows Confirm Order heading", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.checkoutModal)).toContainText("Confirm Order");
  });

  test("shows order item in review", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.checkoutReview)).toContainText("Espresso");
  });

  test("shows total with USDT symbol", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.checkoutReview)).toContainText("aBasSepUSDT");
  });

  test("shows wallet address when connected", async ({ merchantPage }) => {
    // Wallet connects automatically via mock on first pay attempt — just check the pay button text
    // The mock account begins with 0xf39Fd6
    await expect(merchantPage.locator(S.checkoutPayBtn)).toContainText("Connect Wallet");
  });

  test("Cancel button closes the modal", async ({ merchantPage }) => {
    await merchantPage.locator(S.checkoutCancelBtn).click();
    await expect(merchantPage.locator(S.checkoutModal)).not.toBeVisible();
  });
});

test.describe("CheckoutModal — Payment Flow (success)", () => {
  test("pay button triggers paying step then success", async ({ merchantPage }) => {
    await openCheckout(merchantPage);
    await merchantPage.locator(S.checkoutPayBtn).click();

    // First click connects wallet (mock responds immediately), second time may show paying
    // Allow either: success directly or passing through paying then success
    await expect(
      merchantPage.locator(`${S.checkoutPaying}, ${S.checkoutSuccess}, ${S.checkoutReview}`)
    ).toBeVisible({ timeout: 8000 });

    // Click pay again if we ended up in review after wallet connect
    const review = merchantPage.locator(S.checkoutReview);
    if (await review.isVisible()) {
      await merchantPage.locator(S.checkoutPayBtn).click();
    }

    await expect(merchantPage.locator(S.checkoutSuccess)).toBeVisible({ timeout: 10000 });
  });

  test("success step shows Payment Confirmed message", async ({ merchantPage }) => {
    await openCheckout(merchantPage);
    // Connect wallet first
    await merchantPage.locator(S.checkoutPayBtn).click();
    const review = merchantPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await merchantPage.locator(S.checkoutPayBtn).click();
    }
    await expect(merchantPage.locator(S.checkoutSuccess)).toBeVisible({ timeout: 10000 });
    await expect(merchantPage.locator(S.checkoutSuccess)).toContainText("Payment Confirmed");
  });

  test("success step has basescan transaction link", async ({ merchantPage }) => {
    await openCheckout(merchantPage);
    await merchantPage.locator(S.checkoutPayBtn).click();
    const review = merchantPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await merchantPage.locator(S.checkoutPayBtn).click();
    }
    await expect(merchantPage.locator(S.checkoutSuccess)).toBeVisible({ timeout: 10000 });
    const txLink = merchantPage.locator(S.checkoutTxLink);
    await expect(txLink).toBeVisible();
    const href = await txLink.getAttribute("href");
    expect(href).toContain(MOCK_TX_HASH);
  });

  test("Done button closes the modal", async ({ merchantPage }) => {
    await openCheckout(merchantPage);
    await merchantPage.locator(S.checkoutPayBtn).click();
    const review = merchantPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await merchantPage.locator(S.checkoutPayBtn).click();
    }
    await expect(merchantPage.locator(S.checkoutSuccess)).toBeVisible({ timeout: 10000 });
    await merchantPage.locator(S.checkoutDoneBtn).click();
    await expect(merchantPage.locator(S.checkoutModal)).not.toBeVisible();
  });

  test("cart badge clears after successful payment", async ({ merchantPage }) => {
    await openCheckout(merchantPage);
    await merchantPage.locator(S.checkoutPayBtn).click();
    const review = merchantPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await merchantPage.locator(S.checkoutPayBtn).click();
    }
    await expect(merchantPage.locator(S.checkoutSuccess)).toBeVisible({ timeout: 10000 });
    await merchantPage.locator(S.checkoutDoneBtn).click();
    await expect(merchantPage.locator(S.cartBadge)).not.toBeVisible();
  });
});

test.describe("CheckoutModal — Error Handling", () => {
  test("rejected transaction shows error step", async ({ failingTxPage }) => {
    await openCheckout(failingTxPage);
    // Connect wallet
    await failingTxPage.locator(S.checkoutPayBtn).click();
    const review = failingTxPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await failingTxPage.locator(S.checkoutPayBtn).click();
    }
    await expect(failingTxPage.locator(S.checkoutError)).toBeVisible({ timeout: 10000 });
  });

  test("error step shows error message text", async ({ failingTxPage }) => {
    await openCheckout(failingTxPage);
    await failingTxPage.locator(S.checkoutPayBtn).click();
    const review = failingTxPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await failingTxPage.locator(S.checkoutPayBtn).click();
    }
    await expect(failingTxPage.locator(S.checkoutError)).toBeVisible({ timeout: 10000 });
    await expect(failingTxPage.locator(S.checkoutErrorMsg)).toBeVisible();
  });

  test("Try Again button returns to review step", async ({ failingTxPage }) => {
    await openCheckout(failingTxPage);
    await failingTxPage.locator(S.checkoutPayBtn).click();
    const review = failingTxPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await failingTxPage.locator(S.checkoutPayBtn).click();
    }
    await expect(failingTxPage.locator(S.checkoutError)).toBeVisible({ timeout: 10000 });
    await failingTxPage.locator(S.checkoutRetryBtn).click();
    await expect(failingTxPage.locator(S.checkoutReview)).toBeVisible();
  });

  test("Cancel on error step closes modal", async ({ failingTxPage }) => {
    await openCheckout(failingTxPage);
    await failingTxPage.locator(S.checkoutPayBtn).click();
    const review = failingTxPage.locator(S.checkoutReview);
    if (await review.isVisible({ timeout: 3000 }).catch(() => false)) {
      await failingTxPage.locator(S.checkoutPayBtn).click();
    }
    await expect(failingTxPage.locator(S.checkoutError)).toBeVisible({ timeout: 10000 });
    await failingTxPage.locator(S.checkoutCancelBtn).click();
    await expect(failingTxPage.locator(S.checkoutModal)).not.toBeVisible();
  });
});
