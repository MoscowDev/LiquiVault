export type TransactionStage =
  "simulation" | "preparation" | "signing" | "submission" | "confirmation";

export interface TransactionErrorDetails {
  cause?: unknown;
  txHash?: string;
  outcomeUnknown?: boolean;
  contractCode?: number;
}

export class LiquiVaultTransactionError extends Error {
  public readonly txHash?: string;
  public readonly outcomeUnknown: boolean;
  public readonly contractCode?: number;

  constructor(
    public readonly stage: TransactionStage,
    message: string,
    details: TransactionErrorDetails = {},
  ) {
    super(message, { cause: details.cause });
    this.name = "LiquiVaultTransactionError";
    this.txHash = details.txHash;
    this.outcomeUnknown = details.outcomeUnknown ?? false;
    this.contractCode = details.contractCode;
  }
}
