import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { PaymentGuard } from "@/components/PaymentGuard";
import { paymentKey, submitPayment } from "@/lib/repayment";
import { createSDK } from "@/lib/sdk";
import SetupPage from "@/app/setup/page";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it.each(["SUCCESS", "FAILED"])(
  "blocks interrupted repayment until lookup returns %s",
  async (status) => {
    const hash = "a".repeat(64);
    const id = 2n ** 60n;
    localStorage.setItem(paymentKey(id), hash);
    const lookup = vi
      .spyOn(Object.getPrototypeOf(createSDK().rpc.server), "getTransaction")
      .mockResolvedValueOnce({ status: "NOT_FOUND" })
      .mockResolvedValue({ status });
    render(<PaymentGuard id={id}>Pay again</PaymentGuard>);
    await screen.findByText(/still unconfirmed/);
    expect(lookup).toHaveBeenCalledWith(hash);
    expect(screen.queryByText("Pay again")).toBeNull();
    await expect(submitPayment("G", id, vi.fn())).rejects.toThrow(
      /previous payment/,
    );
    fireEvent.click(screen.getByText("Check payment status"));
    if (status === "FAILED") {
      fireEvent.click(await screen.findByText("Enable retry"));
      await screen.findByText("Pay again");
    } else {
      await screen.findByText(/Payment confirmed/);
      expect(screen.queryByText("Pay again")).toBeNull();
    }
  },
);

it("does not guess missing or mismatched metadata", () => {
  vi.stubEnv("NEXT_PUBLIC_BUILD_REVISION", "");
  vi.stubEnv("NEXT_PUBLIC_RECEIPT_CONTRACTS", "");
  const view = render(<SetupPage />);
  expect(screen.getAllByText("Unavailable")).toHaveLength(2);
  vi.stubEnv("NEXT_PUBLIC_RECEIPT_CONTRACTS", "{}");
  view.rerender(<SetupPage />);
  expect(screen.getByText(/Configuration differs/)).toBeTruthy();
});
