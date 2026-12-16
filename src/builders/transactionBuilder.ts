import { Buffer } from "buffer";
import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  nativeToScVal,
  rpc,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import {
  CreateInvoiceParams,
  LiquiVaultConfig,
  RateConfig,
  RiskTier,
} from "../types";

/**
 * Converts a JS/TS value into an authentic Stellar Soroban ScVal.
 */
export function convertArgToScVal(arg: unknown): xdr.ScVal {
  if (xdr.ScVal.is(arg)) return arg;
  if (arg === null || arg === undefined) {
    return xdr.ScVal.scvVoid();
  }
  if (typeof arg === "boolean") {
    return xdr.ScVal.scvBool(arg);
  }
  if (typeof arg === "bigint") {
    return nativeToScVal(arg, { type: "i128" });
  }
  if (typeof arg === "number") {
    if (Number.isInteger(arg) && arg >= 0 && arg <= 0xffffffff) {
      return xdr.ScVal.scvU32(arg);
    }
    return nativeToScVal(BigInt(Math.floor(arg)), { type: "i128" });
  }
  if (typeof arg === "string") {
    if (/^[0-9a-fA-F]{64}$/.test(arg)) {
      return xdr.ScVal.scvBytes(Buffer.from(arg, "hex"));
    }
    try {
      if ((arg.startsWith("G") || arg.startsWith("C")) && arg.length === 56) {
        return new Address(arg).toScVal();
      }
    } catch {
      // Fall through to native string encoding
    }
    if (arg === "TierA") return xdr.ScVal.scvU32(0);
    if (arg === "TierB") return xdr.ScVal.scvU32(1);
    if (arg === "TierC") return xdr.ScVal.scvU32(2);

    return nativeToScVal(arg);
  }
  return nativeToScVal(arg);
}

function unsignedInteger(
  value: number,
  maximum: number,
  field: string,
): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > maximum)
    throw new RangeError(`${field} must be an unsigned integer within range`);
  return value;
}

/**
 * Builds deterministic Stellar Soroban contract invocation transactions for LiquiVault operations.
 */
export class LiquiVaultTransactionBuilder {
  private readonly config: LiquiVaultConfig;

  constructor(config: LiquiVaultConfig) {
    this.config = config;
  }

  /**
   * Encodes a contract call into a deterministic transaction envelope with native Soroban XDR.
   */
  private async encodeEnvelope(
    contractId: string,
    method: string,
    signer: string,
    args: unknown[],
  ): Promise<string> {
    const server = new rpc.Server(this.config.network.rpcUrl, {
      allowHttp: this.config.network.network === "standalone",
    });
    const source = await server.getAccount(signer);
    return this.buildTransaction(source, contractId, method, args).toXDR();
  }

  public buildTransaction(
    source: Account,
    contractId: string,
    method: string,
    args: unknown[],
  ) {
    return new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: this.config.network.networkPassphrase,
    })
      .addOperation(this.buildOperation(contractId, method, args))
      .setTimeout(300)
      .build();
  }

  /**
   * Builds an authentic native Soroban `InvokeHostFunction` operation for a contract call.
   */
  public buildOperation(
    contractId: string,
    method: string,
    args: unknown[],
  ): xdr.Operation {
    const u64Methods = [
      "get_invoice",
      "get_status_code",
      "get_dispute",
      "get_escrow_record",
      "preview_factoring_quote",
    ];
    const scArgs = args.map((arg, index) => {
      if (
        (u64Methods.includes(method) && index === 0) ||
        ([
          "respond_invoice",
          "open_dispute",
          "resolve_dispute",
          "verify_invoice",
          "factor_invoice",
          "settle_invoice",
          "mark_defaulted",
        ].includes(method) &&
          index === 1) ||
        (method === "mint_invoice" && index === 4)
      ) {
        return nativeToScVal(BigInt(arg as bigint), { type: "u64" });
      }
      if (method === "update_rate_config" && index === 1) {
        const cfg = arg as RateConfig;
        if (
          typeof cfg.gracePeriodSeconds !== "bigint" ||
          cfg.gracePeriodSeconds < 0n ||
          cfg.gracePeriodSeconds > 0xffffffffffffffffn
        )
          throw new RangeError(
            "gracePeriodSeconds must be an unsigned 64-bit integer",
          );
        const u32 = (value: number, field: string) =>
          xdr.ScVal.scvU32(unsignedInteger(value, 0xffffffff, field));
        const fields = {
          tier_a_annual_bps: u32(cfg.tierAAnnualBps, "tierAAnnualBps"),
          tier_b_annual_bps: u32(cfg.tierBAnnualBps, "tierBAnnualBps"),
          tier_c_annual_bps: u32(cfg.tierCAnnualBps, "tierCAnnualBps"),
          origination_fee_bps: u32(cfg.originationFeeBps, "originationFeeBps"),
          grace_period_seconds: nativeToScVal(cfg.gracePeriodSeconds, {
            type: "u64",
          }),
        };
        return xdr.ScVal.scvMap(
          Object.entries(fields)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(
              ([key, val]) =>
                new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(key), val }),
            ),
        );
      }
      if (method === "set_junior_yield_bps" && index === 1)
        return xdr.ScVal.scvU32(
          unsignedInteger(arg as number, 0xffffffff, "bps"),
        );
      // invoice_number is a String even when it happens to look like a digest/address.
      if (method === "mint_invoice" && index === 6)
        return xdr.ScVal.scvString(arg as string);
      return convertArgToScVal(arg);
    });
    const contract = new Contract(contractId);
    return contract.call(method, ...scArgs);
  }

  /**
   * Returns base64 XDR of the native Soroban contract call operation.
   */
  public buildOperationXdr(
    contractId: string,
    method: string,
    args: unknown[],
  ): string {
    return this.buildOperation(contractId, method, args).toXDR("base64");
  }

  /**
   * Builds a Soroban transaction invoking `invoice_registry.mint_invoice`.
   */
  public async buildMintInvoiceTx(
    params: CreateInvoiceParams,
  ): Promise<string> {
    if (
      !params.metadataHash ||
      !/^[0-9a-fA-F]{64}$/.test(params.metadataHash)
    ) {
      throw new Error(
        "metadataHash must be a valid 64-character hex SHA-256 digest",
      );
    }
    return this.encodeEnvelope(
      this.config.contracts.invoiceRegistry,
      "mint_invoice",
      params.merchant,
      [
        params.merchant,
        params.debtor,
        params.currency ?? this.config.contracts.usdcToken,
        params.faceValue,
        params.maturityTimestamp,
        params.metadataHash,
        params.invoiceNumber,
        params.riskTier,
      ],
    );
  }

  public async buildOpenDisputeTx(debtor: string, id: bigint, reason: number) {
    if (!Number.isInteger(reason) || reason < 1 || reason > 4)
      throw new RangeError("Invalid dispute reason");
    return this.encodeEnvelope(
      this.config.contracts.invoiceRegistry,
      "open_dispute",
      debtor,
      [debtor, id, reason],
    );
  }
  public async buildResolveDisputeTx(
    caller: string,
    id: bigint,
    round: number,
    cancel: boolean,
  ) {
    if (!Number.isInteger(round) || round < 1 || round > 0xffffffff)
      throw new RangeError("Invalid dispute round");
    return this.encodeEnvelope(
      this.config.contracts.invoiceRegistry,
      "resolve_dispute",
      caller,
      [caller, id, round, cancel],
    );
  }
  public async buildRespondInvoiceTx(
    debtor: string,
    invoiceId: bigint,
    accept: boolean,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.invoiceRegistry,
      "respond_invoice",
      debtor,
      [debtor, invoiceId, accept],
    );
  }

  /**
   * Builds a Soroban transaction invoking `invoice_registry.verify_invoice`.
   */
  public async buildVerifyInvoiceTx(
    caller: string,
    invoiceId: bigint,
    riskTier: RiskTier,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.invoiceRegistry,
      "verify_invoice",
      caller,
      [caller, invoiceId, riskTier],
    );
  }

  /**
   * Builds a Soroban transaction invoking `factoring_escrow.factor_invoice`.
   */
  public async buildFactorInvoiceTx(
    merchant: string,
    invoiceId: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.factoringEscrow,
      "factor_invoice",
      merchant,
      [merchant, invoiceId],
    );
  }

  /**
   * Builds a Soroban transaction invoking `factoring_escrow.settle_invoice`.
   */
  public async buildSettleInvoiceTx(
    payer: string,
    invoiceId: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.factoringEscrow,
      "settle_invoice",
      payer,
      [payer, invoiceId],
    );
  }

  /**
   * Builds a Soroban transaction invoking `liquidity_pool.deposit`.
   */
  public async buildDepositTx(
    provider: string,
    amountUsdc: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.liquidityPool,
      "deposit",
      provider,
      [provider, amountUsdc],
    );
  }

  /**
   * Builds a Soroban transaction invoking `liquidity_pool.withdraw`.
   */
  public async buildWithdrawTx(
    provider: string,
    sharesToBurn: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.liquidityPool,
      "withdraw",
      provider,
      [provider, sharesToBurn],
    );
  }

  /**
   * Builds a Soroban transaction invoking `liquidity_pool.deposit_junior` (first-loss tranche).
   */
  public async buildDepositJuniorTx(
    provider: string,
    amountUsdc: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.liquidityPool,
      "deposit_junior",
      provider,
      [provider, amountUsdc],
    );
  }

  /**
   * Builds a Soroban transaction invoking `liquidity_pool.withdraw_junior`.
   */
  public async buildWithdrawJuniorTx(
    provider: string,
    sharesToBurn: bigint,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.liquidityPool,
      "withdraw_junior",
      provider,
      [provider, sharesToBurn],
    );
  }

  /**
   * Builds a Soroban transaction invoking `liquidity_pool.set_junior_yield_bps` (admin only).
   */
  public async buildSetJuniorYieldBpsTx(
    admin: string,
    bps: number,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.liquidityPool,
      "set_junior_yield_bps",
      admin,
      [admin, bps],
    );
  }

  /**
   * Builds a Soroban transaction invoking `factoring_escrow.set_paused` (admin only).
   */
  public async buildSetEscrowPausedTx(
    admin: string,
    paused: boolean,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.factoringEscrow,
      "set_paused",
      admin,
      [admin, paused],
    );
  }

  /**
   * Builds a Soroban transaction invoking `factoring_escrow.update_rate_config` (admin only).
   */
  public async buildUpdateRateConfigTx(
    admin: string,
    rateConfig: RateConfig,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.factoringEscrow,
      "update_rate_config",
      admin,
      [admin, rateConfig],
    );
  }

  /**
   * Builds a Soroban transaction invoking `factoring_escrow.transfer_admin` (admin only).
   */
  public async buildTransferEscrowAdminTx(
    admin: string,
    newAdmin: string,
  ): Promise<string> {
    return this.encodeEnvelope(
      this.config.contracts.factoringEscrow,
      "transfer_admin",
      admin,
      [admin, newAdmin],
    );
  }
}
