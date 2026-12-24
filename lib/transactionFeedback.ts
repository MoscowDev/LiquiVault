import { LiquiVaultTransactionError } from "@liquivault/sdk";
import type { UIProtocolTransaction } from "./sdk";

export type NotificationTone = "success" | "error" | "unknown";

export interface TransactionFeedback {
  message: string;
  tone: NotificationTone;
  /** Explorer URL for a submitted transaction whose outcome must be checked. */
  lookupUrl: string | null;
}

export function explorerTransactionUrl(hash: string, network: string) {
  const path = network.toLowerCase() === "public" ? "public" : "testnet";
  return `https://stellar.expert/explorer/${path}/tx/${encodeURIComponent(hash)}`;
}

/**
 * Describe a failed write. Unknown outcomes are never reported as success:
 * a submitted transaction can still confirm after the client stops waiting.
 */
export function describeTransactionFailure(
  error: unknown,
  network: string,
  action?: UIProtocolTransaction["type"],
): TransactionFeedback {
  if (!(error instanceof LiquiVaultTransactionError))
    return { message: String(error), tone: "error", lookupUrl: null };
  if (error.outcomeUnknown && error.txHash)
    return {
      message: `Outcome unknown after ${error.stage}: transaction ${error.txHash} may still confirm. Look it up before retrying.`,
      tone: "unknown",
      lookupUrl: explorerTransactionUrl(error.txHash, network),
    };
  if (
    network.toLowerCase() === "testnet" &&
    error.stage === "simulation" &&
    /missing trustline|no trustline|trustline (?:is )?(?:missing|not found)|trustlineentryismissing/i.test(
      error.message,
    )
  )
    return {
      message:
        "A token trustline is missing. Check the sending and receiving accounts. Open Setup → Missing LVTEST trustline? to verify the issuer before retrying.",
      tone: "error",
      lookupUrl: null,
    };
  if (
    action === "MINT_INVOICE" &&
    error.stage === "simulation" &&
    error.contractCode === 12
  )
    return {
      message:
        "This wallet already registered that document. Check your existing invoices before submitting another one.",
      tone: "error",
      lookupUrl: null,
    };
  const code =
    error.contractCode === undefined
      ? ""
      : ` (contract error #${error.contractCode})`;
  return {
    message: `Transaction failed during ${error.stage}${code}: ${error.message}`,
    tone: "error",
    lookupUrl: error.txHash
      ? explorerTransactionUrl(error.txHash, network)
      : null,
  };
}
