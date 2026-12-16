/** Error codes are local to the emitting contract. Nested calls can fail in a different contract. */
const contractErrors = {
  invoice_registry: {
    1: "AlreadyInitialized",
    2: "NotInitialized",
    3: "Unauthorized",
    4: "InvoiceNotFound",
    5: "InvalidFaceValue",
    6: "InvalidMaturityTimestamp",
    7: "InvalidStatusTransition",
    8: "InvoiceAlreadyFactored",
    9: "ArithmeticOverflow",
    10: "SameParties",
    11: "ContractPaused",
    12: "DuplicateDocument",
    13: "InvalidDisputeReason",
  },
  liquidity_pool: {
    1: "AlreadyInitialized",
    2: "NotInitialized",
    3: "Unauthorized",
    4: "InvalidAmount",
    5: "InsufficientShares",
    6: "InsufficientPoolLiquidity",
    7: "ArithmeticOverflow",
    8: "ZeroSharesMinted",
    9: "ZeroAssetsReturned",
    10: "InvalidReserveFactor",
    11: "PoolPaused",
    12: "RepaymentExceedsDeployed",
    13: "TrancheWipedOut",
    14: "JuniorCoverageTooLow",
    15: "InvalidJuniorYieldBps",
    16: "WithdrawalLocked",
  },
  factoring_escrow: {
    1: "AlreadyInitialized",
    2: "NotInitialized",
    3: "Unauthorized",
    4: "InvoiceNotVerified",
    5: "NotInvoiceOwner",
    6: "InvoiceAlreadyExpired",
    7: "EscrowNotFound",
    8: "EscrowAlreadySettled",
    9: "ArithmeticOverflow",
    10: "InvalidRateConfiguration",
    11: "DiscountExceedsFaceValue",
    12: "GracePeriodNotElapsed",
    13: "ContractPaused",
    14: "CurrencyMismatch",
  },
} as const;

export type LiquiVaultContract = keyof typeof contractErrors;

export function contractErrorName(
  contract: LiquiVaultContract,
  code: number,
): string | undefined {
  const names: Readonly<Record<number, string>> = contractErrors[contract];
  return names[code];
}
