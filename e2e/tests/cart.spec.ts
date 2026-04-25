import { expect } from "@playwright/test";
import { test } from "../fixtures/wallet.fixture";
import { S } from "../helpers/selectors";

async function addProductToCart(page: import("@playwright/test").Page, index = 0) {
  const card = page.locator(S.productCard).nth(index);
  await card.locator(S.addToCartBtn).click();
}

test.describe("Cart Drawer — Open and Close", () => {
  test("cart icon opens the drawer", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await merchantPage.locator(S.cartButton).click();
    await expect(merchantPage.locator(S.cartDrawer)).toBeVisible();
  });

  test("close button hides the drawer", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await merchantPage.locator(S.cartButton).click();
    await expect(merchantPage.locator(S.cartDrawer)).toBeVisible();
    await merchantPage.locator(S.cartCloseBtn).click();
    await expect(merchantPage.locator(S.cartDrawer)).not.toBeVisible();
  });

  test("empty cart shows empty state", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await merchantPage.locator(S.cartButton).click();
    await expect(merchantPage.locator(S.cartEmpty)).toBeVisible();
  });

  test("adding an item opens the cart drawer automatically", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await addProductToCart(merchantPage);
    await expect(merchantPage.locator(S.cartDrawer)).toBeVisible();
  });
});

test.describe("Cart Drawer — Item Management", () => {
  test.beforeEach(async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await addProductToCart(merchantPage, 0); // Espresso $3.50
    // Cart drawer opens automatically
  });

  test("item appears in cart with correct name", async ({ merchantPage }) => {
    const item = merchantPage.locator(S.cartItem).first();
    await expect(item).toContainText("Espresso");
  });

  test("item shows price per unit", async ({ merchantPage }) => {
    const item = merchantPage.locator(S.cartItem).first();
    await expect(item).toContainText("$3.50");
  });

  test("cart shows 1 item initially", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.cartItem)).toHaveCount(1);
  });

  test("increase quantity button updates qty display", async ({ merchantPage }) => {
    await merchantPage.locator(S.cartItem).first().locator(S.cartItemIncrease).click();
    await expect(merchantPage.locator(S.cartItem).first().locator(S.cartItemQty)).toHaveText("2");
  });

  test("decrease quantity to 0 removes item from cart", async ({ merchantPage }) => {
    await merchantPage.locator(S.cartItem).first().locator(S.cartItemDecrease).click();
    await expect(merchantPage.locator(S.cartItem)).toHaveCount(0);
    await expect(merchantPage.locator(S.cartEmpty)).toBeVisible();
  });

  test("remove button removes item", async ({ merchantPage }) => {
    await merchantPage.locator(S.cartItem).first().locator(S.cartItemRemove).click();
    await expect(merchantPage.locator(S.cartItem)).toHaveCount(0);
  });

  test("cart total shows USDT symbol", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.cartTotal)).toContainText("aBasSepUSDT");
  });
});

test.describe("Cart Drawer — Multiple Items", () => {
  test("adding two products shows both in cart", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await addProductToCart(merchantPage, 0); // opens cart
    await merchantPage.locator(S.cartCloseBtn).click();
    await addProductToCart(merchantPage, 1); // opens cart again
    await expect(merchantPage.locator(S.cartItem)).toHaveCount(2);
  });
});

test.describe("Cart Drawer — Checkout Trigger", () => {
  test.beforeEach(async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await addProductToCart(merchantPage, 0);
  });

  test("Proceed to Payment button is visible when cart has items", async ({ merchantPage }) => {
    await expect(merchantPage.locator(S.proceedToPayment)).toBeVisible();
  });

  test("clicking Proceed to Payment opens CheckoutModal", async ({ merchantPage }) => {
    await merchantPage.locator(S.proceedToPayment).click();
    await expect(merchantPage.locator(S.checkoutModal)).toBeVisible();
  });
});
