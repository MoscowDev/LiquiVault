// @vitest-environment node
import { it, expect, vi } from "vitest";
import { createSDK } from "@/lib/sdk";
import { submitDecision, submitDispute } from "@/lib/debtor";
import {
  Account,
  Keypair,
  TransactionBuilder,
  Networks,
  Transaction,
} from "@stellar/stellar-sdk";
it.each([
  ["respond_invoice", true],
  ["respond_invoice", false],
  ["open_dispute", { reason: 2 }],
  ["resolve_dispute", { round: 3, cancel: true }],
] as const)(
  "encodes %s with a full-width ID and action %j",
  async (method, action) => {
    const sdk = createSDK(),
      debtor = Keypair.random().publicKey();
    vi.spyOn(sdk.rpc.server, "getAccount").mockResolvedValue(
      new Account(debtor, "3"),
    );
    const execute = vi
      .spyOn(sdk.rpc, "executeContractCall")
      .mockRejectedValue(new Error("stop before signing"));
    await expect(
      typeof action === "boolean"
        ? submitDecision(sdk, debtor, 2n ** 60n, action, vi.fn())
        : submitDispute(sdk, debtor, 2n ** 60n, action, vi.fn()),
    ).rejects.toThrow("stop before signing");
    const tx = TransactionBuilder.fromXDR(
      execute.mock.calls[0][0],
      Networks.TESTNET,
    ) as Transaction;
    expect(tx.source).toBe(debtor);
    const envelope = tx.toEnvelope();
    if (envelope.type !== "envelopeTypeTx") throw Error("wrong transaction");
    const body = envelope.v1.tx.operations[0].body;
    if (body.type !== "invokeHostFunction") throw Error("wrong operation");
    const fn = body.invokeHostFunctionOp.hostFunction;
    if (fn.type !== "hostFunctionTypeInvokeContract")
      throw Error("wrong host call");
    expect(fn.invokeContract.args[1].type).toBe("scvU64");
    expect(fn.invokeContract.args[1].value).toBe(2n ** 60n);
    expect(fn.invokeContract.functionName.toString()).toBe(method);
    expect(fn.invokeContract.args.slice(2).map((arg) => arg.value)).toEqual(
      typeof action === "boolean"
        ? [action]
        : "reason" in action
          ? [action.reason]
          : [action.round, action.cancel],
    );
  },
);
