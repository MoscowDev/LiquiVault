import { LiquiVaultTransactionError } from "@liquivault/sdk";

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
): TransactionFeedback {
  if (!(error instanceof LiquiVaultTransactionError))
    return { message: String(error), tone: "error", lookupUrl: null };
  if (error.outcomeUnknown && error.txHash)
    return {
      message: `Outcome unknown after ${error.stage}: transaction ${error.txHash} may still confirm. Look it up before retrying.`,
      tone: "unknown",
      lookupUrl: explorerTransactionUrl(error.txHash, network),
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
