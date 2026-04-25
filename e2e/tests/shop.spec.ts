import { expect } from "@playwright/test";
import { test } from "../fixtures/wallet.fixture";
import { S } from "../helpers/selectors";

// Products by category from src/lib/products.ts
const HOT_PRODUCTS = ["Espresso", "Latte", "Cappuccino", "Americano"];
const COLD_PRODUCTS = ["Cold Brew", "Iced Latte"];
const SPECIAL_PRODUCTS = ["Matcha Latte", "Caramel Macchiato"];
const FOOD_PRODUCTS = ["Butter Croissant", "Avocado Toast"];

test.describe("Shop Page — Hero & Branding", () => {
  test("renders Block Brew heading and subtitle", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    const hero = merchantPage.locator(S.heroSection);
    await expect(hero).toBeVisible();
    await expect(hero.getByRole("heading", { level: 1 })).toContainText("Block Brew Coffee");
    await expect(hero).toContainText("aBasSepUSDT");
  });

  test("header shows logo text", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await expect(merchantPage.locator(S.headerLogo)).toContainText("Block Brew");
  });

  test("header shows Connect MetaMask button when wallet not yet connected", async ({ noWalletPage }) => {
    await noWalletPage.goto("/");
    await expect(noWalletPage.locator(S.connectWalletBtn)).toBeVisible();
  });

  test("trust badges appear in hero section", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    const hero = merchantPage.locator(S.heroSection);
    await expect(hero).toContainText("MetaMask Payments");
    await expect(hero).toContainText("On-Chain Receipt");
  });
});

test.describe("Shop Page — Product Grid", () => {
  test("displays all 10 products", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await expect(merchantPage.locator(S.productCard)).toHaveCount(10);
  });

  test("each product card shows name and price", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    const cards = merchantPage.locator(S.productCard);
    const firstCard = cards.first();
    await expect(firstCard.locator(S.productName)).toBeVisible();
    await expect(firstCard.locator(S.productPrice)).toBeVisible();
    await expect(firstCard.locator(S.productPrice)).toContainText("$");
  });

  test("all products have Add to Cart button initially", async ({ merchantPage }) => {
    await merchantPage.goto("/");
    await expect(merchantPage.locator(S.addToCartBtn)).toHaveCount(10);
  });
});

test.describe("Shop Page — Category Filtering", () => {
  test.beforeEach(async ({ merchantPage }) => {
    await merchantPage.goto("/");
  });

  test("All filter shows 10 products", async ({ merchantPage }) => {
    await merchantPage.locator(S.categoryBtn("all")).click();
    await expect(merchantPage.locator(S.productCard)).toHaveCount(10);
  });

  test("Hot Drinks filter shows 4 products", async ({ merchantPage }) => {
    await merchantPage.locator(S.categoryBtn("hot")).click();
    await expect(merchantPage.locator(S.productCard)).toHaveCount(4);
    for (const name of HOT_PRODUCTS) {
      await expect(merchantPage.locator(S.productCard).filter({ hasText: name })).toBeVisible();
    }
  });

  test("Cold Drinks filter shows 2 products", async ({ merchantPage }) => {
    await merchantPage.locator(S.categoryBtn("cold")).click();
    await expect(merchantPage.locator(S.productCard)).toHaveCount(2);
    for (const name of COLD_PRODUCTS) {
      await expect(merchantPage.locator(S.productCard).filter({ hasText: name })).toBeVisible();
    }
  });

  test("Specials filter shows 2 products", async ({ merchantPage }) => {
    await merchantPage.locator(S.categoryBtn("special")).click();
    await expect(merchantPage.locator(S.productCard)).toHaveCount(2);
    for (const name of SPECIAL_PRODUCTS) {
      await expect(merchantPage.locator(S.productCard).filter({ hasText: name })).toBeVisible();
    }
  });

  test("Food filter shows 2 products", async ({ merchantPage }) => {
    await merchantPage.locator(S.categoryBtn("food")).click();
    await expect(merchantPage.locator(S.productCard)).toHaveCount(2);
    for (const name of FOOD_PRODUCTS) {
      await expect(merchantPage.locator(S.productCard).filter({ hasText: name })).toBeVisible();
    }
  });
});

test.describe("Shop Page — Add to Cart", () => {
  test.beforeEach(async ({ merchantPage }) => {
    await merchantPage.goto("/");
  });

  test("clicking Add to Cart shows quantity controls", async ({ merchantPage }) => {
    const firstCard = merchantPage.locator(S.productCard).first();
    await firstCard.locator(S.addToCartBtn).click();
    await expect(firstCard.locator(S.qtyDisplay)).toBeVisible();
    await expect(firstCard.locator(S.qtyDisplay)).toHaveText("1");
    await expect(firstCard.locator(S.qtyDecrease)).toBeVisible();
    await expect(firstCard.locator(S.qtyIncrease)).toBeVisible();
  });

  test("cart badge updates in header after adding item", async ({ merchantPage }) => {
    const firstCard = merchantPage.locator(S.productCard).first();
    await firstCard.locator(S.addToCartBtn).click();
    await expect(merchantPage.locator(S.cartBadge)).toBeVisible();
    await expect(merchantPage.locator(S.cartBadge)).toHaveText("1");
  });

  test("pressing + increases quantity and badge count", async ({ merchantPage }) => {
    const firstCard = merchantPage.locator(S.productCard).first();
    await firstCard.locator(S.addToCartBtn).click();
    await firstCard.locator(S.qtyIncrease).click();
    await expect(firstCard.locator(S.qtyDisplay)).toHaveText("2");
    await expect(merchantPage.locator(S.cartBadge)).toHaveText("2");
  });

  test("decreasing quantity to 0 restores Add to Cart button", async ({ merchantPage }) => {
    const firstCard = merchantPage.locator(S.productCard).first();
    await firstCard.locator(S.addToCartBtn).click();
    await firstCard.locator(S.qtyDecrease).click();
    await expect(firstCard.locator(S.addToCartBtn)).toBeVisible();
    await expect(merchantPage.locator(S.cartBadge)).not.toBeVisible();
  });
});
