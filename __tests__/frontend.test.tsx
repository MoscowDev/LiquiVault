import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { webcrypto } from "node:crypto";
Object.defineProperty(window, "crypto", {
  value: webcrypto,
  configurable: true,
});
import { WalletProvider, useWallet } from "@/context/WalletContext";
import {
  quoteForUI,
  toUnits,
  checkJuniorWithdrawal,
  splitTrancheYield,
} from "@/lib/sdk";
import { LiquiVaultTransactionError, RiskTier } from "@liquivault/sdk";
import { formatUSDC, generateInvoiceMetadataHash } from "@/lib/utils";
const fake = vi.hoisted(() => ({
  installed: false,
  fail: false,
  failWith: null as unknown,
  confirmed: false,
  address: "GREAL",
  passphrase: "Test SDF Network ; September 2015",
  balance: null as null | ((address: string) => Promise<bigint>),
  write: null as null | (() => Promise<void>),
}));
vi.mock("@liquivault/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@liquivault/sdk")>();
  return {
    ...actual,
    LiquiVaultSDK: class {
      wallet = {
        isConnected: async () => fake.installed,
        connect: async () => ({
          publicKey: fake.address,
          networkPassphrase: fake.passphrase,
        }),
      };
      liquidityPool = {
        getPoolState: async () => ({
          totalAssets: 1000000000n,
          totalShares: 1000000000n,
          deployedCapital: 0n,
          reserveFactorBps: 1000,
          treasury: "GTREASURY",
        }),
        getJuniorState: async () => ({ totalAssets: 0n, totalShares: 0n }),
        getLPPosition: async () => ({ shares: 0n, depositedUsdc: 0n }),
        getJuniorPosition: async () => ({ shares: 0n, depositedUsdc: 0n }),
        deposit: async () => {
          if (fake.write) await fake.write();
          if (fake.fail) throw new Error("Wallet rejected");
          if (fake.failWith) throw fake.failWith;
          fake.confirmed = true;
          return {
            txHash: "real-confirmed-hash",
            ledger: 123,
            status: "SUCCESS",
            returnValue: 10000000n,
          };
        },
      };
      invoiceRegistry = { getMerchantInvoices: async () => [] };
      rpc = {
        simulateViewCall: async (
          _contract: string,
          method: string,
          args: string[],
        ) =>
          method === "get_protocol_metrics"
            ? [0n, 0n]
            : method === "get_junior_yield_bps"
              ? 3000
              : fake.balance && method === "balance"
                ? fake.balance(args[0])
                : 0n,
      };
    },
  };
});
function Probe() {
  const wallet = useWallet();
  return (
    <>
      <span>{wallet.isConnected ? "Connected" : "Disconnected"}</span>
      <span>Invoices: {wallet.invoices.length}</span>
      <span>Balance: {wallet.usdcBalance}</span>
      <span>{wallet.lastNotification}</span>
      <span data-testid="tone">{wallet.notificationTone}</span>
      <span data-testid="lookup">{wallet.notificationLookupUrl ?? ""}</span>
      <span data-testid="signing">{String(wallet.isSigning)}</span>
      <span data-testid="activity">
        {wallet.transactions.map((t) => t.txHash).join(",")}
      </span>
      <button onClick={wallet.connectWallet}>Connect</button>
      <button onClick={wallet.disconnectWallet}>Disconnect</button>
      <button onClick={() => void wallet.depositLiquidity(1).catch(() => {})}>
        Deposit
      </button>
    </>
  );
}
afterEach(() => {
  cleanup();
  fake.installed = false;
  fake.fail = false;
  fake.failWith = null;
  fake.confirmed = false;
  fake.address = "GREAL";
  fake.passphrase = "Test SDF Network ; September 2015";
  fake.balance = null;
  fake.write = null;
});
describe("real wallet state", () => {
  it.each(["signing", "simulation", "submission"] as const)(
    "recovers from a definite %s failure after reconnecting",
    async (stage) => {
      fake.installed = true;
      fake.failWith = new LiquiVaultTransactionError(
        stage,
        stage === "signing" ? "User rejected signature" : "Request rejected",
      );
      render(
        <WalletProvider>
          <Probe />
        </WalletProvider>,
      );
      fireEvent.click(screen.getByText("Connect"));
      await screen.findByText("Connected");
      fireEvent.click(screen.getByText("Deposit"));
      await screen.findByText(new RegExp("Transaction failed during " + stage));
      expect(screen.getByTestId("signing").textContent).toBe("false");
      expect(screen.getByTestId("activity").textContent).toBe("");
      expect(fake.confirmed).toBe(false);
      fireEvent.click(screen.getByText("Disconnect"));
      await screen.findByText("Disconnected");
      expect(screen.queryByText(/Transaction failed/)).toBeNull();
      fake.failWith = null;
      fireEvent.click(screen.getByText("Connect"));
      await screen.findByText("Connected");
      fireEvent.click(screen.getByText("Deposit"));
      await screen.findByText("real-confirmed-hash");
      expect(screen.getByTestId("activity").textContent).toBe(
        "real-confirmed-hash",
      );
      expect(screen.getByTestId("signing").textContent).toBe("false");
    },
  );
  it("explains a typed contract error without recording activity", async () => {
    fake.installed = true;
    fake.failWith = new LiquiVaultTransactionError(
      "simulation",
      "Simulation failed: HostError: Error(Contract, #16)",
      { contractCode: 16 },
    );
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText("Connected");
    fireEvent.click(screen.getByText("Deposit"));
    await screen.findByText(
      /Transaction failed during simulation \(contract error #16\)/,
    );
    expect(screen.getByTestId("tone").textContent).toBe("error");
    expect(screen.getByTestId("lookup").textContent).toBe("");
    expect(screen.getByTestId("activity").textContent).toBe("");
  });
  it("shows the submitted hash for an unknown outcome and never reports success", async () => {
    fake.installed = true;
    fake.failWith = new LiquiVaultTransactionError(
      "confirmation",
      "Confirmation timed out",
      { txHash: "abc123", outcomeUnknown: true },
    );
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText("Connected");
    fireEvent.click(screen.getByText("Deposit"));
    await screen.findByText(
      /Outcome unknown after confirmation: transaction abc123 may still confirm/,
    );
    expect(screen.getByTestId("tone").textContent).toBe("unknown");
    expect(screen.getByTestId("lookup").textContent).toBe(
      "https://stellar.expert/explorer/testnet/tx/abc123",
    );
    expect(screen.getByTestId("activity").textContent).toBe("");
    expect(screen.queryByText(/Confirmed in ledger/)).toBeNull();
  });
  it("refuses the wrong network", async () => {
    fake.installed = true;
    fake.passphrase = "Public Global Stellar Network ; September 2015";
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText(/Switch Freighter/);
    expect(screen.getByText("Disconnected")).toBeDefined();
  });
  it("ignores a delayed account read after disconnect", async () => {
    fake.installed = true;
    let release!: (value: bigint) => void;
    let requested = false;
    fake.balance = async (address) =>
      address === "GREAL"
        ? new Promise<bigint>((resolve) => {
            release = resolve;
            requested = true;
          })
        : 0n;
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await waitFor(() => expect(requested).toBe(true));
    fireEvent.click(screen.getByText("Disconnect"));
    release(990000000n);
    await waitFor(() => expect(screen.getByText("Balance: 0")).toBeDefined());
    expect(screen.getByText("Disconnected")).toBeDefined();
  });
  it("does not attach a completed old-session write to a new session", async () => {
    fake.installed = true;
    let release!: () => void;
    let requested = false;
    fake.write = () =>
      new Promise<void>((resolve) => {
        release = resolve;
        requested = true;
      });
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText("Connected");
    fireEvent.click(screen.getByText("Deposit"));
    await waitFor(() => expect(requested).toBe(true));
    fireEvent.click(screen.getByText("Disconnect"));
    fake.address = "GSECOND";
    fake.balance = async () => 420000000n;
    fireEvent.click(screen.getByText("Connect"));
    expect(screen.getByText("Disconnected")).toBeDefined();
    await act(async () => release());
    expect(fake.confirmed).toBe(true);
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText("Balance: 42");
    expect(screen.queryByText("real-confirmed-hash")).toBeNull();
    expect(screen.queryByText(/Confirmed in ledger/)).toBeNull();
    expect(screen.getByText("Connected")).toBeDefined();
    expect(screen.getByText("Balance: 42")).toBeDefined();
  });
  it("keeps the newer balance when a refresh completes out of order", async () => {
    fake.installed = true;
    let release!: (value: bigint) => void;
    const balance = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<bigint>((resolve) => {
            release = resolve;
          }),
      )
      .mockResolvedValue(420000000n);
    fake.balance = balance;
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await waitFor(() => expect(balance).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText("Deposit"));
    await screen.findByText("Balance: 42");
    await act(async () => release(990000000n));
    expect(screen.getByText("Balance: 42")).toBeDefined();
    expect(screen.queryByText("Balance: 99")).toBeNull();
  });
  it("starts disconnected without fabricated invoices and refuses a missing extension", async () => {
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    expect(screen.getByText("Disconnected")).toBeDefined();
    expect(screen.getByText("Invoices: 0")).toBeDefined();
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText(/Install and unlock Freighter/);
    expect(screen.getByText("Disconnected")).toBeDefined();
  });
  it("records confirmed writes, but leaves rejected writes out of activity", async () => {
    fake.installed = true;
    render(
      <WalletProvider>
        <Probe />
      </WalletProvider>,
    );
    fireEvent.click(screen.getByText("Connect"));
    await screen.findByText("Connected");
    fake.fail = true;
    fireEvent.click(screen.getByText("Deposit"));
    await screen.findByText(/Wallet rejected/);
    expect(screen.queryByText("real-confirmed-hash")).toBeNull();
    fake.fail = false;
    fireEvent.click(screen.getByText("Deposit"));
    await waitFor(() => expect(fake.confirmed).toBe(true));
    await screen.findByText("real-confirmed-hash");
  });
});
it("displays the contract quote including its origination fee and effective 214 bps", () => {
  const q = quoteForUI(
    {
      invoiceId: 1n,
      faceValue: 100000000000n,
      riskTier: RiskTier.TierB,
      durationSeconds: 5183953,
      timeDiscountAmount: 1643820712n,
      originationFeeAmount: 500000000n,
      totalDiscount: 2143820712n,
      netPayout: 97856179288n,
      effectiveDiscountBps: 214,
    },
    1000,
  );
  expect(q.effectiveDiscountBps).toBe(214);
  expect(q.netPayoutUsdc).toBe(9785.6179288);
});
it("converts positive token units and rejects invalid input", () => {
  expect(toUnits(1.25)).toBe(12500000n);
  expect(() => toUnits(NaN)).toThrow();
  expect(() => toUnits(-1)).toThrow();
  expect(formatUSDC(10000000n, true)).toBe("1.00 LVTEST");
  expect(formatUSDC(1n, true)).toBe("0.0000001 LVTEST");
  expect(formatUSDC(NaN)).toBe("Unavailable");
  expect(() => toUnits(0.00000001)).toThrow();
  expect(() => toUnits(1.00000009)).toThrow();
});
it("caps junior yield by capital and enforces first-loss coverage", () => {
  expect(splitTrancheYield(1800, 20000, 3000, 60000)).toEqual({
    juniorYieldUsdc: 450,
    seniorYieldUsdc: 1350,
  });
  expect(checkJuniorWithdrawal(20000, 20000, 50000, 50000).allowed).toBe(false);
});
it("hashes invoice metadata", async () => {
  expect(await generateInvoiceMetadataHash("invoice")).toMatch(
    /^[a-f0-9]{64}$/,
  );
});

import MerchantPage from "@/app/merchant/page";
import { describeTransactionFailure } from "@/lib/transactionFeedback";

it("hashes identical file bytes consistently and clears a stale digest on file failure", async () => {
  render(
    <WalletProvider>
      <MerchantPage />
    </WalletProvider>,
  );
  const picker = screen.getByLabelText("Invoice document");
  const digest = screen.getByLabelText(/Document SHA-256/) as HTMLInputElement;
  const file = {
    size: 3,
    arrayBuffer: async () => new Uint8Array([97, 98, 99]).buffer,
  };
  for (let i = 0; i < 2; i++) {
    fireEvent.change(picker, { target: { files: [file] } });
    await waitFor(() =>
      expect(digest.value).toBe(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      ),
    );
  }
  fireEvent.change(picker, { target: { files: [{ size: 0 }] } });
  expect(digest.value).toBe("");
  expect(screen.getByRole("alert").textContent).toMatch(/non-empty/);
});

it("guides Testnet users only for explicit missing trustline failures", () => {
  const feedback = (message: string, network = "testnet") =>
    describeTransactionFailure(
      new LiquiVaultTransactionError("simulation", message),
      network,
    ).message;
  expect(feedback("no trustline")).toContain("verify the issuer");
  expect(feedback("insufficient balance")).not.toContain("issuer");
  expect(feedback("no trustline", "public")).not.toContain("LVTEST");
});

it("only identifies code 12 as a duplicate for invoice registration", () => {
  const error = new LiquiVaultTransactionError(
    "simulation",
    "simulation failed",
    { contractCode: 12 },
  );
  expect(
    describeTransactionFailure(error, "testnet", "MINT_INVOICE").message,
  ).toContain("already registered");
  expect(
    describeTransactionFailure(error, "testnet", "LP_DEPOSIT").message,
  ).toContain("contract error #12");
});
