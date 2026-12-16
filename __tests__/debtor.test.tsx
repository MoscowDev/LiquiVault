import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createSDK, STELLAR_CONFIG } from "@/lib/sdk";
import { readInvoice } from "@/lib/debtor";
import VerifierPage from "@/app/verifier/page";
import DebtorPage from "@/app/debtor/page";
const wallet = vi.hoisted(() => ({
  publicKey: "GDEBTOR",
  isConnected: true,
  disputeInvoice: vi.fn(),
  isSigning: false,
  respondInvoice: vi.fn(),
}));
vi.mock("@/context/WalletContext", () => ({ useWallet: () => wallet }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  wallet.respondInvoice.mockReset();
  wallet.disputeInvoice.mockReset();
});
it("recovers appended statuses on the pinned SDK", async () => {
  const sdk = createSDK();
  vi.spyOn(sdk.invoiceRegistry, "getInvoice").mockResolvedValue({
    status: undefined,
  } as unknown as Awaited<ReturnType<typeof sdk.invoiceRegistry.getInvoice>>);
  vi.spyOn(sdk.rpc, "simulateViewCall")
    .mockResolvedValueOnce(5)
    .mockResolvedValueOnce(6);
  expect((await readInvoice(sdk, 1n)).status).toBe("Acknowledged");
  expect((await readInvoice(sdk, 2n)).status).toBe("Rejected");
});
it.each([true, false])(
  "shows pending actions only until a confirmed decision (%s)",
  async (accept) => {
    const sdk = createSDK();
    const rpc = Object.getPrototypeOf(sdk.rpc);
    const registry = Object.getPrototypeOf(sdk.invoiceRegistry);
    vi.spyOn(rpc, "simulateViewCall").mockResolvedValue([7n]);
    const row = {
      invoiceId: 7n,
      debtor: "GDEBTOR",
      merchant: "GMERCHANT",
      invoiceNumber: "A",
      currency: STELLAR_CONFIG.contracts.usdcToken,
      faceValue: 123000000n,
      maturityTimestamp: 2000000000,
      status: "Issued",
    };
    vi.spyOn(registry, "getInvoice")
      .mockResolvedValueOnce(row)
      .mockResolvedValue({
        ...row,
        status: accept ? "Acknowledged" : "Rejected",
      });
    wallet.respondInvoice.mockResolvedValue(undefined);
    render(<DebtorPage />);
    fireEvent.click(
      await screen.findByText(accept ? "Accept invoice" : "Reject invoice"),
    );
    expect(wallet.respondInvoice).toHaveBeenCalledWith(7n, accept);
    await screen.findByText(accept ? /Acknowledged/ : /Rejected/);
    expect(screen.queryByText("Accept invoice")).toBeNull();
    expect(screen.queryByText("Reject invoice")).toBeNull();
  },
);

it("opens a dispute against a verified invoice with the chosen reason", async () => {
  const sdk = createSDK();
  vi.spyOn(
    Object.getPrototypeOf(sdk.rpc),
    "simulateViewCall",
  ).mockResolvedValue([7n]);
  const row = {
    invoiceId: 7n,
    debtor: "GDEBTOR",
    faceValue: 100n,
    maturityTimestamp: 2000000000,
  };
  vi.spyOn(Object.getPrototypeOf(sdk.invoiceRegistry), "getInvoice")
    .mockResolvedValueOnce({ ...row, status: "Verified" })
    .mockResolvedValue({ ...row, status: "Disputed" });
  wallet.disputeInvoice.mockResolvedValue(undefined);
  render(<DebtorPage />);
  fireEvent.change(await screen.findByLabelText(/Dispute reason/), {
    target: { value: "3" },
  });
  fireEvent.click(screen.getByText("Open dispute"));
  await screen.findByText(/Financing is blocked/);
  expect(wallet.disputeInvoice).toHaveBeenCalledWith(7n, { reason: 3 });
  expect(screen.queryByText("Open dispute")).toBeNull();
});
it.each([true, false])(
  "binds resolution to the inspected dispute round (%s)",
  async (cancel) => {
    const sdk = createSDK();
    vi.spyOn(
      Object.getPrototypeOf(sdk.rpc),
      "simulateViewCall",
    ).mockResolvedValue([2, 3]);
    vi.spyOn(
      Object.getPrototypeOf(sdk.invoiceRegistry),
      "getInvoice",
    ).mockResolvedValue({ invoiceId: 7n, status: "Disputed" });
    wallet.disputeInvoice.mockResolvedValue(undefined);
    render(<VerifierPage />);
    fireEvent.change(screen.getByLabelText("Invoice ID"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByText("Inspect invoice"));
    await screen.findByText(/Document mismatch/);
    expect(screen.queryByText("Approve inspected invoice")).toBeNull();
    fireEvent.click(
      screen.getByText(
        cancel ? "Cancel invoice permanently" : "Return for debtor review",
      ),
    );
    expect(wallet.disputeInvoice).toHaveBeenCalledWith(7n, {
      round: 2,
      cancel,
    });
    await screen.findByText("Inspect invoice");
  },
);
