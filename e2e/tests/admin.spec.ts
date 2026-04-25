import { expect } from "@playwright/test";
import { test } from "../fixtures/wallet.fixture";
import { S } from "../helpers/selectors";

// Mock the sepolia.base.org JSON-RPC to prevent real blockchain calls in dashboard tests
async function mockBlockchainRpc(page: import("@playwright/test").Page) {
  await page.route("https://sepolia.base.org", async (route) => {
    const body = route.request().postDataJSON() as { method?: string; id?: number };
    const method = body?.method ?? "";
    const id = body?.id ?? 1;

    // Return safe defaults for all RPC methods the admin page uses
    if (method === "eth_blockNumber") {
      await route.fulfill({ json: { jsonrpc: "2.0", id, result: "0x12d687" } });
    } else if (method === "eth_getLogs" || method === "eth_getFilterLogs") {
      await route.fulfill({ json: { jsonrpc: "2.0", id, result: [] } });
    } else if (method === "eth_call") {
      await route.fulfill({ json: { jsonrpc: "2.0", id, result: "0x" } });
    } else if (method === "eth_getBlockByNumber") {
      await route.fulfill({
        json: {
          jsonrpc: "2.0",
          id,
          result: {
            number: "0x12d687",
            timestamp: "0x" + Math.floor(Date.now() / 1000).toString(16),
            hash: "0x" + "b".repeat(64),
          },
        },
      });
    } else {
      await route.fulfill({ json: { jsonrpc: "2.0", id, result: null } });
    }
  });
}

test.describe("Admin Page — Login Form (no wallet)", () => {
  test("renders Admin Dashboard heading", async ({ noWalletPage }) => {
    await noWalletPage.goto("/admin");
    await expect(noWalletPage.getByRole("heading", { name: "Admin Dashboard" })).toBeVisible();
  });

  test("renders Block Brew · Sales & Orders subtitle", async ({ noWalletPage }) => {
    await noWalletPage.goto("/admin");
    await expect(noWalletPage.getByText("Block Brew · Sales & Orders")).toBeVisible();
  });

  test("shows Connect Merchant Wallet sign-in button", async ({ noWalletPage }) => {
    await noWalletPage.goto("/admin");
    await expect(noWalletPage.locator(S.adminSigninBtn)).toBeVisible();
    await expect(noWalletPage.locator(S.adminSigninBtn)).toContainText("Connect Merchant Wallet");
  });

  test("shows instructions list", async ({ noWalletPage }) => {
    await noWalletPage.goto("/admin");
    await expect(noWalletPage.getByText("Connect your")).toBeVisible();
  });

  test("Back to Shop link navigates to /", async ({ noWalletPage }) => {
    await noWalletPage.goto("/admin");
    await noWalletPage.getByRole("link", { name: "← Back to Shop" }).click();
    await expect(noWalletPage).toHaveURL("/");
  });
});

test.describe("Admin Page — Wrong Wallet Auth", () => {
  test("non-merchant wallet signing shows Access denied error", async ({
    page,
    exposeOtherSigner,
  }) => {
    void exposeOtherSigner; // fixture injects mock + exposeFunction
    await mockBlockchainRpc(page);
    await page.goto("/admin");

    // Sign-in button first connects wallet, then click again to sign
    await page.locator(S.adminSigninBtn).click();

    // After connect, button text changes to "Sign to Authenticate"
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();

    await expect(page.locator(S.adminAuthError)).toBeVisible({ timeout: 8000 });
    await expect(page.locator(S.adminAuthError)).toContainText("Access denied");
  });
});

test.describe("Admin Page — Successful Auth", () => {
  test("merchant wallet + valid signature shows dashboard", async ({
    page,
    exposeMerchantSigner,
  }) => {
    void exposeMerchantSigner; // fixture injects mock + exposeFunction
    await mockBlockchainRpc(page);
    await page.goto("/admin");

    // First click connects wallet
    await page.locator(S.adminSigninBtn).click();
    // Second click signs the message
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();

    await expect(page.locator(S.adminDashboard)).toBeVisible({ timeout: 10000 });
  });

  test("dashboard shows Block Brew Admin header", async ({
    page,
    exposeMerchantSigner,
  }) => {
    void exposeMerchantSigner;
    await mockBlockchainRpc(page);
    await page.goto("/admin");
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminDashboard)).toBeVisible({ timeout: 10000 });
    await expect(page.locator(S.adminDashboard)).toContainText("Block Brew Admin");
  });

  test("dashboard shows summary cards", async ({ page, exposeMerchantSigner }) => {
    void exposeMerchantSigner;
    await mockBlockchainRpc(page);
    await page.goto("/admin");
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminDashboard)).toBeVisible({ timeout: 10000 });

    await expect(page.locator(S.adminTotalTx)).toBeVisible();
    await expect(page.locator(S.adminTotalRev)).toBeVisible();
    await expect(page.locator(S.adminMerchantCard)).toBeVisible();
  });

  test("Log Out button returns to login form", async ({ page, exposeMerchantSigner }) => {
    void exposeMerchantSigner;
    await mockBlockchainRpc(page);
    await page.goto("/admin");
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminDashboard)).toBeVisible({ timeout: 10000 });

    await page.locator(S.adminLogoutBtn).click();
    await expect(page.locator(S.adminSigninBtn)).toBeVisible();
  });

  test("Refresh button is visible on dashboard", async ({ page, exposeMerchantSigner }) => {
    void exposeMerchantSigner;
    await mockBlockchainRpc(page);
    await page.goto("/admin");
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminSigninBtn)).toContainText("Sign to Authenticate", {
      timeout: 5000,
    });
    await page.locator(S.adminSigninBtn).click();
    await expect(page.locator(S.adminDashboard)).toBeVisible({ timeout: 10000 });
    await expect(page.locator(S.adminRefreshBtn)).toBeVisible();
  });
});
