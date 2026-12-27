import { createSDK, STELLAR_CONFIG } from "./sdk";

export function paymentKey(id: string | bigint) {
  return [
    "liquivault",
    STELLAR_CONFIG.networkPassphrase,
    STELLAR_CONFIG.contracts.escrowRouting,
    BigInt(id),
  ].join(":");
}

export function pending(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return "Storage unavailable";
  }
}

export function clearPayment(key: string, hash: string) {
  if (pending(key) === hash) {
    localStorage.removeItem(key);
    window.dispatchEvent(new Event("payment-change"));
  }
}

export async function submitPayment(
  actor: string,
  id: string | bigint,
  sign: (xdr: string) => Promise<string>,
) {
  const key = paymentKey(id);
  function check() {
    if (pending(key) !== null)
      throw new Error("Check the previous payment before retrying.");
  }
  check();
  let saved = "";
  const sdk = createSDK((hash) => {
    check();
    localStorage.setItem(key, hash);
    saved = hash;
    window.dispatchEvent(new Event("payment-change"));
  });
  try {
    return await sdk.factoringEscrow.settleInvoice(actor, BigInt(id), sign);
  } catch (error) {
    if (
      saved &&
      error instanceof Error &&
      "outcomeUnknown" in error &&
      error.outcomeUnknown === false
    )
      clearPayment(key, saved);
    throw error;
  }
}
