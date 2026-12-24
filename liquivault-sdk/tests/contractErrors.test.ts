import { expect, it } from "vitest";
import { contractErrorName } from "../src";

it("distinguishes the same code across contracts and preserves unknown codes", () => {
  expect(contractErrorName("invoice_registry", 12)).toBe("DuplicateDocument");
  expect(contractErrorName("liquidity_pool", 12)).toBe(
    "RepaymentExceedsDeployed",
  );
  expect(contractErrorName("factoring_escrow", 12)).toBe(
    "GracePeriodNotElapsed",
  );
  expect(contractErrorName("invoice_registry", 999)).toBeUndefined();
});
