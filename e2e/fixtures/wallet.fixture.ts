import { test as base, type Page } from "@playwright/test";
import { Wallet } from "ethers";
import {
  buildMockScript,
  buildNoWalletScript,
  type MockWalletConfig,
} from "../helpers/mock-ethereum";
import {
  MERCHANT_TEST_ADDRESS,
  MERCHANT_TEST_PRIVKEY,
  OTHER_TEST_ADDRESS,
  OTHER_TEST_PRIVKEY,
  BASE_SEPOLIA_CHAIN_ID,
  MOCK_TX_HASH,
  TOKEN_BALANCE_100_USDT,
} from "../helpers/test-data";

const MERCHANT_CONFIG: MockWalletConfig = {
  account: MERCHANT_TEST_ADDRESS,
  chainId: BASE_SEPOLIA_CHAIN_ID,
  tokenBalance: TOKEN_BALANCE_100_USDT,
  txHash: MOCK_TX_HASH,
};

const OTHER_CONFIG: MockWalletConfig = {
  account: OTHER_TEST_ADDRESS,
  chainId: BASE_SEPOLIA_CHAIN_ID,
  tokenBalance: TOKEN_BALANCE_100_USDT,
  txHash: MOCK_TX_HASH,
};

const FAILING_TX_CONFIG: MockWalletConfig = {
  ...MERCHANT_CONFIG,
  shouldRejectTx: true,
};

type WalletFixtures = {
  merchantPage: Page;
  otherWalletPage: Page;
  failingTxPage: Page;
  noWalletPage: Page;
  /** Expose Node-side ethers signing so admin page's verifyMessage() succeeds */
  exposeMerchantSigner: void;
  exposeOtherSigner: void;
};

export const test = base.extend<WalletFixtures>({
  merchantPage: async ({ page }, use) => {
    await page.addInitScript(buildMockScript(MERCHANT_CONFIG));
    await use(page);
  },

  otherWalletPage: async ({ page }, use) => {
    await page.addInitScript(buildMockScript(OTHER_CONFIG));
    await use(page);
  },

  failingTxPage: async ({ page }, use) => {
    await page.addInitScript(buildMockScript(FAILING_TX_CONFIG));
    await use(page);
  },

  noWalletPage: async ({ page }, use) => {
    await page.addInitScript(buildNoWalletScript());
    await use(page);
  },

  exposeMerchantSigner: async ({ page }, use) => {
    await page.exposeFunction(
      "__signMessageNode",
      async (msg: string): Promise<string> => {
        const wallet = new Wallet(MERCHANT_TEST_PRIVKEY);
        return wallet.signMessage(msg);
      }
    );
    await page.addInitScript(
      buildMockScript({ ...MERCHANT_CONFIG, useExposedSigner: true })
    );
    await use();
  },

  exposeOtherSigner: async ({ page }, use) => {
    await page.exposeFunction(
      "__signMessageNode",
      async (msg: string): Promise<string> => {
        const wallet = new Wallet(OTHER_TEST_PRIVKEY);
        return wallet.signMessage(msg);
      }
    );
    await page.addInitScript(
      buildMockScript({ ...OTHER_CONFIG, useExposedSigner: true })
    );
    await use();
  },
});

export { expect } from "@playwright/test";
