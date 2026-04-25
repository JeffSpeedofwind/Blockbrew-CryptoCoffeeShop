/**
 * Builds an inline JavaScript string that, when injected into the browser via
 * page.addInitScript(), sets window.ethereum to a full EIP-1193 mock provider.
 *
 * This lets the app's WalletContext (ethers.js v6 BrowserProvider) work without
 * a real MetaMask extension.
 */

export interface MockWalletConfig {
  account: string;
  chainId: string;       // hex, e.g. "0x14a34"
  tokenBalance: string;  // uint256 as decimal string, e.g. "100000000" = 100 USDT
  txHash: string;
  shouldRejectTx?: boolean;
  shouldRejectSign?: boolean;
  /** When true, personal_sign calls window.__signMessageNode(hexMsg) exposed from Node */
  useExposedSigner?: boolean;
}

export function buildMockScript(config: MockWalletConfig): string {
  const encodedBalance =
    "0x" + BigInt(config.tokenBalance).toString(16).padStart(64, "0");

  const serialized = JSON.stringify({
    account: config.account,
    chainId: config.chainId,
    encodedBalance,
    txHash: config.txHash,
    shouldRejectTx: config.shouldRejectTx ?? false,
    shouldRejectSign: config.shouldRejectSign ?? false,
    useExposedSigner: config.useExposedSigner ?? false,
  });

  return `
(function () {
  const C = ${serialized};

  // ERC-20 function selectors
  const SEL_BALANCE_OF = "0x70a08231";
  const SEL_DECIMALS   = "0x313ce567";
  const SEL_SYMBOL     = "0x95d89b41";
  const SEL_NAME       = "0x06fdde03";
  const SEL_TRANSFER   = "0xa9059cbb";
  const SEL_ALLOWANCE  = "0xdd62ed3e";
  const SEL_APPROVE    = "0x095ea7b3";

  function hexToNum(h) { return parseInt(h, 16); }

  function encodeUint256(v) {
    return "0x" + BigInt(v).toString(16).padStart(64, "0");
  }

  function encodeString(str) {
    const bytes = new TextEncoder().encode(str);
    const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
    const len = str.length.toString(16).padStart(64, "0");
    const data = hex.padEnd(64, "0");
    return "0x" +
      "0000000000000000000000000000000000000000000000000000000000000020" +
      len + data;
  }

  // Minimal EventEmitter
  const _listeners = {};
  function on(ev, fn) { (_listeners[ev] = _listeners[ev] || []).push(fn); return mock; }
  function off(ev, fn) { _listeners[ev] = (_listeners[ev] || []).filter(x => x !== fn); return mock; }
  function emit(ev, ...args) { (_listeners[ev] || []).forEach(fn => fn(...args)); }

  async function request({ method, params = [] }) {
    switch (method) {
      case "eth_requestAccounts":
      case "eth_accounts":
        return [C.account];

      case "eth_chainId":
        return C.chainId;

      case "net_version":
        return String(hexToNum(C.chainId));

      case "wallet_switchEthereumChain":
      case "wallet_addEthereumChain":
        return null;

      case "eth_blockNumber":
        return "0x12d687";

      case "eth_getTransactionCount":
        return "0x1";

      case "eth_gasPrice":
        return "0x" + (1_000_000_000).toString(16);

      case "eth_maxFeePerGas":
      case "eth_maxPriorityFeePerGas":
        return "0x" + (1_500_000_000).toString(16);

      case "eth_estimateGas":
        return "0x" + (65_000).toString(16);

      case "eth_sendTransaction": {
        if (C.shouldRejectTx) {
          const e = new Error("MetaMask Tx Signature: User denied transaction signature.");
          e.code = 4001;
          throw e;
        }
        return C.txHash;
      }

      case "eth_getTransactionReceipt": {
        if (params[0] === C.txHash) {
          return {
            transactionHash: C.txHash,
            blockNumber: "0x12d688",
            blockHash: "0x" + "a".repeat(64),
            status: "0x1",
            gasUsed: "0x" + (50_000).toString(16),
            cumulativeGasUsed: "0x" + (50_000).toString(16),
            logs: [],
            logsBloom: "0x" + "0".repeat(512),
            contractAddress: null,
            to: C.account,
            from: C.account,
            type: "0x2",
            effectiveGasPrice: "0x" + (1_000_000_000).toString(16),
          };
        }
        return null;
      }

      case "eth_getBlockByHash":
      case "eth_getBlockByNumber": {
        const ts = Math.floor(Date.now() / 1000);
        return {
          number: params[0] || "0x12d687",
          hash: "0x" + "b".repeat(64),
          parentHash: "0x" + "0".repeat(64),
          timestamp: "0x" + ts.toString(16),
          transactions: [],
          miner: "0x" + "0".repeat(40),
          difficulty: "0x0",
          gasLimit: "0x1c9c380",
          gasUsed: "0x0",
          extraData: "0x",
          nonce: "0x0000000000000000",
          baseFeePerGas: "0x" + (1_000_000_000).toString(16),
        };
      }

      case "eth_call": {
        const data = ((params[0] || {}).data || "").toLowerCase();
        const sel = data.slice(0, 10);

        if (sel === SEL_BALANCE_OF) return C.encodedBalance;
        if (sel === SEL_DECIMALS)   return encodeUint256(6);
        if (sel === SEL_SYMBOL)     return encodeString("aBasSepUSDT");
        if (sel === SEL_NAME)       return encodeString("Aave Base Sepolia USDT");
        if (sel === SEL_ALLOWANCE)  return encodeUint256("115792089237316195423570985008687907853269984665640564039457584007913129639935");
        if (sel === SEL_TRANSFER)   return encodeUint256(1); // bool true
        if (sel === SEL_APPROVE)    return encodeUint256(1);
        return "0x";
      }

      case "personal_sign":
      case "eth_sign": {
        if (C.shouldRejectSign) {
          const e = new Error("MetaMask Personal Message Signature: User denied message signature.");
          e.code = 4001;
          throw e;
        }
        if (C.useExposedSigner && typeof window.__signMessageNode === "function") {
          // params[0] is hex-encoded message for personal_sign
          const hexMsg = params[0];
          // Convert hex to utf8 string
          const bytes = hexMsg.replace(/^0x/, "").match(/.{1,2}/g) || [];
          const msg = bytes.map(b => String.fromCharCode(parseInt(b, 16))).join("");
          return await window.__signMessageNode(msg);
        }
        // Fallback non-verifiable signature (fine for non-admin tests)
        return "0x" + "1b".repeat(65);
      }

      case "eth_getLogs":
        return [];

      default:
        console.warn("[MockEthereum] unhandled:", method, params);
        return null;
    }
  }

  const mock = {
    isMetaMask: true,
    isConnected: () => true,
    chainId: C.chainId,
    selectedAddress: C.account,
    request,
    on,
    off,
    removeListener: off,
    addListener: on,
    emit,
    _isMockProvider: true,
  };

  // Override any existing ethereum before page scripts run
  Object.defineProperty(window, "ethereum", {
    value: mock,
    writable: true,
    configurable: true,
  });

  console.log("[MockEthereum] ready — account:", C.account, "chain:", C.chainId);
})();
`;
}

export function buildNoWalletScript(): string {
  return `
(function () {
  Object.defineProperty(window, "ethereum", {
    value: undefined,
    writable: true,
    configurable: true,
  });
  delete window.ethereum;
})();
`;
}
