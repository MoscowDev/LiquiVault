import {
  Account,
  BASE_FEE,
  Keypair,
  Operation,
  rpc,
  scValToNative,
  SorobanDataBuilder,
  Transaction,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import {
  LiquiVaultConfig,
  SimulationResult,
  TransactionResult,
} from "../types";
import { LiquiVaultTransactionBuilder } from "../builders/transactionBuilder";
import { LiquiVaultTransactionError } from "./transactionError";

/** Injectable official RPC server, so tests exercise the same XDR path as production. */
export type RpcTransportHandler = rpc.Server;

export interface PreparationPlan {
  networkPassphrase: string;
  rpcUrl: string;
  source: string;
  sequence: string;
  simulatedAtLedger: number;
  mode: "normal" | "automatic-restoration" | "manual-restoration-required";
  /** Simulation estimate, in stroops. Re-simulate before signing. */
  minResourceFeeStroops: string;
  restorationKeys: string[];
  preparedXdr: string | null;
}

export interface FootprintRestoration {
  networkPassphrase: string;
  rpcUrl: string;
  restorationKeys: string[];
  preparedXdr: string;
  totalFeeStroops: string;
}

const TIMESTAMP_KEYS = new Set([
  "issuedAt",
  "maturityTimestamp",
  "lastDepositTimestamp",
  "factoredAt",
  "settledAt",
  "durationSeconds",
]);
export function decodeContractValue(value: unknown, key = ""): any {
  if (typeof value === "bigint" && TIMESTAMP_KEYS.has(key))
    return Number(value);
  if (value instanceof Uint8Array)
    return Array.from(value)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  if (Array.isArray(value)) return value.map((v) => decodeContractValue(v));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        const camel = k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
        if (camel === "riskTier" && typeof v === "number")
          return [camel, ["TierA", "TierB", "TierC"][v]];
        if (camel === "status" && typeof v === "number") {
          const statuses =
            "net_payout" in value && !("owner" in value)
              ? ["Active", "Settled", "Defaulted"]
              : [
                  "Issued",
                  "Verified",
                  "Factored",
                  "Settled",
                  "Defaulted",
                  "Acknowledged",
                  "Rejected",
                  "Disputed",
                  "Cancelled",
                ];
          return [camel, statuses[v]];
        }
        return [camel, decodeContractValue(v, camel)];
      }),
    );
  }
  return value;
}

export class StellarRpcHelper {
  public readonly server: rpc.Server;
  constructor(
    private readonly config: LiquiVaultConfig,
    server?: rpc.Server,
  ) {
    this.server =
      server ??
      new rpc.Server(config.network.rpcUrl, {
        allowHttp: config.network.network === "standalone",
      });
  }
  private async simulate(tx: ReturnType<typeof TransactionBuilder.fromXDR>) {
    const sim = await this.server
      .simulateTransaction(tx)
      .catch((cause: unknown) => {
        throw new LiquiVaultTransactionError(
          "simulation",
          `Simulation failed: ${String(cause)}`,
          { cause },
        );
      });
    if (rpc.Api.isSimulationError(sim)) {
      const match = sim.error.match(/Error\(Contract, #(\d+)\)/);
      throw new LiquiVaultTransactionError(
        "simulation",
        `Simulation failed: ${sim.error}`,
        {
          contractCode: match ? Number(match[1]) : undefined,
        },
      );
    }
    return sim;
  }
  /** Inspect fees and restoration without signing or submitting. Plans expire with ledger/sequence changes. */
  public async planContractCall(
    unsignedTxXdr: string,
  ): Promise<PreparationPlan> {
    const tx = TransactionBuilder.fromXDR(
      unsignedTxXdr,
      this.config.network.networkPassphrase,
    );
    if (
      !(tx instanceof Transaction) ||
      tx.operations.length !== 1 ||
      tx.operations[0].type !== "invokeHostFunction"
    )
      throw new Error("Restoration planning requires one contract invocation");
    const sim = await this.simulate(tx);
    const base = {
      networkPassphrase: this.config.network.networkPassphrase,
      rpcUrl: this.config.network.rpcUrl,
      source: tx.source,
      sequence: tx.sequence,
      simulatedAtLedger: sim.latestLedger,
    };
    if (rpc.Api.isSimulationRestore(sim)) {
      return {
        ...base,
        mode: "manual-restoration-required",
        minResourceFeeStroops: sim.restorePreamble.minResourceFee,
        restorationKeys: sim.restorePreamble.transactionData
          .getReadWrite()
          .map((key) => key.toXDR("base64")),
        preparedXdr: null,
      };
    }
    if (!rpc.Api.isSimulationSuccess(sim))
      throw new Error("Unsupported simulation response");
    const data = sim.transactionData.build();
    const indices =
      data.ext.type === "resourceExt"
        ? data.ext.resourceExt.archivedSorobanEntries
        : [];
    const keys = data.resources.footprint.readWrite;
    const restorationKeys = indices.map((index) => {
      if (!keys[index]) throw new Error("Invalid simulation restoration index");
      return keys[index].toXDR("base64");
    });
    return {
      ...base,
      mode: indices.length ? "automatic-restoration" : "normal",
      minResourceFeeStroops: sim.minResourceFee,
      restorationKeys,
      preparedXdr: rpc.assembleTransaction(tx, sim).build().toXDR(),
    };
  }
  public async simulateTransaction<T = unknown>(
    txXdr: string,
  ): Promise<SimulationResult<T>> {
    const sim = await this.simulate(
      TransactionBuilder.fromXDR(txXdr, this.config.network.networkPassphrase),
    );
    if (!rpc.Api.isSimulationSuccess(sim) || rpc.Api.isSimulationRestore(sim))
      throw new LiquiVaultTransactionError(
        "simulation",
        "Simulation failed: restoration required",
      );
    return {
      success: true,
      returnValue: decodeContractValue(
        sim.result ? scValToNative(sim.result.retval) : undefined,
      ),
      minResourceFeeStroops: sim.minResourceFee,
    };
  }
  /** Prepare a separate, same-source restore. The caller explicitly approves its exact XDR. */
  public async prepareFootprintRestoration(
    unsignedInvocationXdr: string,
  ): Promise<FootprintRestoration> {
    const plan = await this.planContractCall(unsignedInvocationXdr);
    if (plan.restorationKeys.length === 0)
      throw new LiquiVaultTransactionError(
        "preparation",
        "No archived footprint to restore",
      );

    const source = await this.server.getAccount(plan.source);
    const footprint = new SorobanDataBuilder().setReadWrite(
      plan.restorationKeys.map((key) => xdr.LedgerKey.fromXDR(key, "base64")),
    );
    const restore = new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: plan.networkPassphrase,
    })
      .addOperation(Operation.restoreFootprint())
      .setSorobanData(footprint.build())
      .setTimeout(60)
      .build();
    const sim = await this.simulate(restore);
    if (!rpc.Api.isSimulationSuccess(sim) || rpc.Api.isSimulationRestore(sim))
      throw new LiquiVaultTransactionError(
        "preparation",
        "Could not prepare the restore operation",
      );
    const prepared = rpc.assembleTransaction(restore, sim).build();
    return {
      networkPassphrase: plan.networkPassphrase,
      rpcUrl: plan.rpcUrl,
      restorationKeys: sim.transactionData
        .getReadWrite()
        .map((key) => key.toXDR("base64")),
      preparedXdr: prepared.toXDR(),
      totalFeeStroops: prepared.fee,
    };
  }

  /** Confirm restoration before rebuilding the invocation with the current account sequence. */
  public async executeFootprintRestoration(
    restoration: FootprintRestoration,
    signTransaction: (xdr: string) => Promise<string>,
  ): Promise<TransactionResult<void>> {
    const { networkPassphrase, rpcUrl } = this.config.network;
    if (
      restoration.networkPassphrase !== networkPassphrase ||
      restoration.rpcUrl !== rpcUrl
    )
      throw new LiquiVaultTransactionError(
        "preparation",
        "Restoration network does not match",
      );
    const prepared = TransactionBuilder.fromXDR(
      restoration.preparedXdr,
      networkPassphrase,
    );
    if (
      !(prepared instanceof Transaction) ||
      prepared.operations.length !== 1 ||
      prepared.operations[0].type !== "restoreFootprint"
    )
      throw new LiquiVaultTransactionError(
        "preparation",
        "Expected one prepared restore operation",
      );
    return this.signAndConfirm<void>(prepared, signTransaction);
  }
  public async simulateViewCall<T>(
    contractId: string,
    method: string,
    args: unknown[],
  ): Promise<T> {
    // Simulation needs a syntactically valid source, but read-only calls need no funded account or signature.
    const source = new Account(Keypair.random().publicKey(), "0");
    const tx = new LiquiVaultTransactionBuilder(this.config).buildTransaction(
      source,
      contractId,
      method,
      args,
    );
    const sim = await this.simulateTransaction<T>(tx.toXDR());
    return sim.returnValue;
  }
  public async executeContractCall<T>(
    unsignedTxXdr: string,
    signTransaction: (xdr: string) => Promise<string>,
  ): Promise<TransactionResult<T>> {
    const tx = TransactionBuilder.fromXDR(
      unsignedTxXdr,
      this.config.network.networkPassphrase,
    );
    const prepared = await this.server
      .prepareTransaction(tx)
      .catch((cause: unknown) => {
        throw new LiquiVaultTransactionError(
          "preparation",
          `Preparation failed: ${String(cause)}`,
          { cause },
        );
      });
    return this.signAndConfirm<T>(prepared, signTransaction);
  }

  private async signAndConfirm<T>(
    prepared: Transaction,
    signTransaction: (xdr: string) => Promise<string>,
  ): Promise<TransactionResult<T>> {
    let signed: ReturnType<typeof TransactionBuilder.fromXDR>;
    try {
      signed = TransactionBuilder.fromXDR(
        await signTransaction(prepared.toXDR()),
        this.config.network.networkPassphrase,
      );
    } catch (cause) {
      throw new LiquiVaultTransactionError(
        "signing",
        cause instanceof Error ? cause.message : String(cause),
        { cause },
      );
    }
    if (
      !(signed instanceof Transaction) ||
      !signed.hash().every((byte, i) => byte === prepared.hash()[i])
    )
      throw new LiquiVaultTransactionError(
        "signing",
        "Wallet changed the transaction body",
      );
    const localHash = Array.from(signed.hash(), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const submitted = await this.server
      .sendTransaction(signed)
      .catch((error: unknown) => {
        throw new LiquiVaultTransactionError(
          "submission",
          `Submission outcome unknown for ${localHash}: ${String(error)}. Check this hash before retrying.`,
          { cause: error, txHash: localHash, outcomeUnknown: true },
        );
      });
    if (submitted.status !== "PENDING" && submitted.status !== "DUPLICATE") {
      throw new LiquiVaultTransactionError(
        "submission",
        `Submission ${submitted.status}: ${submitted.hash}`,
        { txHash: submitted.hash },
      );
    }
    for (let attempt = 0; attempt < 60; attempt++) {
      const result = await this.server
        .getTransaction(submitted.hash)
        .catch((error: unknown) => {
          throw new LiquiVaultTransactionError(
            "confirmation",
            `Confirmation unavailable for ${submitted.hash}: ${String(error)}. Check this hash before retrying.`,
            { cause: error, txHash: submitted.hash, outcomeUnknown: true },
          );
        });
      if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
        return {
          txHash: submitted.hash,
          status: "SUCCESS",
          ledger: result.ledger,
          returnValue: decodeContractValue(
            result.returnValue ? scValToNative(result.returnValue) : undefined,
          ),
          feeChargedStroops: result.resultXdr.feeCharged.toString(),
        };
      }
      if (result.status === rpc.Api.GetTransactionStatus.FAILED)
        throw new LiquiVaultTransactionError(
          "confirmation",
          `Transaction failed: ${submitted.hash}`,
          { txHash: submitted.hash },
        );
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new LiquiVaultTransactionError(
      "confirmation",
      `Confirmation timed out; transaction may still confirm. Check hash ${submitted.hash} before retrying.`,
      { txHash: submitted.hash, outcomeUnknown: true },
    );
  }
}
