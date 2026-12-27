import { it, expect, vi } from "vitest";
import {
  Account,
  Keypair,
  Networks,
  nativeToScVal,
  rpc,
  StrKey,
  TransactionBuilder,
  Transaction,
  xdr,
} from "@stellar/stellar-sdk";
import { LiquiVaultSDK, StellarRpcHelper, decodeContractValue } from "../src";
const contract = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";
const config = {
  network: {
    network: "testnet" as const,
    rpcUrl: "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
    networkPassphrase: Networks.TESTNET,
  },
  contracts: {
    invoiceRegistry: contract,
    liquidityPool: contract,
    factoringEscrow: contract,
    usdcToken: contract,
  },
};
const signer = Keypair.random();
const sdk = new LiquiVaultSDK(config);
function transaction() {
  return sdk.builder.buildTransaction(
    new Account(signer.publicKey(), "42"),
    contract,
    "factor_invoice",
    [signer.publicKey(), 7n],
  );
}
function argsFor(op: xdr.Operation) {
  if (op.body.type !== "invokeHostFunction")
    throw new Error("Expected invocation");
  const host = op.body.invokeHostFunctionOp.hostFunction;
  if (host.type !== "hostFunctionTypeInvokeContract")
    throw new Error("Expected contract call");
  return host.invokeContract.args;
}
it("creates parseable transaction XDR with a source, next sequence, fee and u64 ID", () => {
  const tx = TransactionBuilder.fromXDR(
    transaction().toXDR(),
    Networks.TESTNET,
  ) as Transaction;
  expect(tx.source).toBe(signer.publicKey());
  expect(tx.sequence).toBe("43");
  expect(BigInt(tx.fee)).toBeGreaterThan(0n);
  const envelope = transaction().toEnvelope();
  if (envelope.type !== "envelopeTypeTx")
    throw new Error("Expected transaction");
  const args = argsFor(envelope.v1.tx.operations[0]);
  expect(args[1].type).toBe("scvU64");
});
it("encodes maturity as u64 and amount as i128", () => {
  const op = sdk.builder.buildOperation(contract, "mint_invoice", [
    signer.publicKey(),
    signer.publicKey(),
    contract,
    100n,
    1800000000,
    "aa".repeat(32),
    "TierA",
    "TierB",
  ]);
  const args = argsFor(op);
  expect(args[3].type).toBe("scvI128");
  expect(args[4].type).toBe("scvU64");
  expect(args[6].type).toBe("scvString");
  expect(args[7].value).toBe(1);
});
it("encodes admin operation fields as contract addresses, bools, symbols and unsigned integers", () => {
  const admin = signer.publicKey();
  const build = (method: string, value: unknown) =>
    argsFor(sdk.builder.buildOperation(contract, method, [admin, value]));
  expect(build("set_paused", true).map((arg) => arg.type)).toEqual([
    "scvAddress",
    "scvBool",
  ]);
  expect(
    build("transfer_admin", Keypair.random().publicKey()).map(
      (arg) => arg.type,
    ),
  ).toEqual(["scvAddress", "scvAddress"]);
  expect(build("set_junior_yield_bps", 3000)[1].type).toBe("scvU32");
  expect(() => build("set_junior_yield_bps", -1)).toThrow(RangeError);
  const rates = {
    tierAAnnualBps: 600,
    tierBAnnualBps: 1000,
    tierCAnnualBps: 1500,
    originationFeeBps: 50,
    gracePeriodSeconds: 604800n,
  };
  const encoded = build("update_rate_config", rates)[1];
  if (encoded.type !== "scvMap" || !encoded.value)
    throw new Error("Expected rate map");
  expect(encoded.value.map(({ key, val }) => [key.type, val.type])).toEqual([
    ["scvSymbol", "scvU64"],
    ...Array.from({ length: 4 }, () => ["scvSymbol", "scvU32"]),
  ]);
  expect(() =>
    build("update_rate_config", { ...rates, tierAAnnualBps: 1.5 }),
  ).toThrow(RangeError);
});
it.each(["source", "fee", "destination", "arguments"])(
  "rejects a signer that changes the %s",
  async (changed) => {
    const tx = transaction();
    const server = {
      prepareTransaction: vi.fn().mockResolvedValue(tx),
      sendTransaction: vi.fn(),
    };
    const source =
      changed === "source" ? Keypair.random().publicKey() : tx.source;
    const target =
      changed === "destination"
        ? StrKey.encodeContract(Buffer.alloc(32, 1))
        : contract;
    const modified = new TransactionBuilder(new Account(source, "42"), {
      fee: changed === "fee" ? "200" : tx.fee,
      networkPassphrase: Networks.TESTNET,
      timebounds: tx.timeBounds,
    })
      .addOperation(
        sdk.builder.buildOperation(target, "factor_invoice", [
          signer.publicKey(),
          changed === "arguments" ? 8n : 7n,
        ]),
      )
      .build();
    await expect(
      new StellarRpcHelper(
        config,
        server as unknown as rpc.Server,
      ).executeContractCall(tx.toXDR(), async () => modified.toXDR()),
    ).rejects.toThrow("Wallet changed the transaction body");
    expect(server.sendTransaction).not.toHaveBeenCalled();
  },
);
it("decodes contract field names, numeric enums, timestamps and IDs", () => {
  expect(
    decodeContractValue({
      invoice_id: 1n,
      maturity_timestamp: 1800000000n,
      risk_tier: 1,
      status: 0,
    }),
  ).toEqual({
    invoiceId: 1n,
    maturityTimestamp: 1800000000,
    riskTier: "TierB",
    status: "Issued",
  });
});
it("exposes the contract code from a Soroban simulation error", async () => {
  const server = {
    simulateTransaction: vi.fn().mockResolvedValue({
      error: "HostError: Error(Contract, #16)",
      latestLedger: 123,
      events: [],
    }),
  };
  const helper = new StellarRpcHelper(config, server as unknown as rpc.Server);
  await expect(
    helper.simulateTransaction(transaction().toXDR()),
  ).rejects.toMatchObject({
    stage: "simulation",
    contractCode: 16,
    outcomeUnknown: false,
  });
});
it("prepares before signing and waits through NOT_FOUND for confirmed return value", async () => {
  const tx = transaction();
  const prepared = TransactionBuilder.cloneFrom(tx, { fee: "1234" }).build();
  const server = {
    prepareTransaction: vi.fn().mockResolvedValue(prepared),
    sendTransaction: vi
      .fn()
      .mockResolvedValue({ status: "PENDING", hash: "confirmed-hash" }),
    getTransaction: vi
      .fn()
      .mockResolvedValueOnce({ status: "NOT_FOUND" })
      .mockResolvedValue({
        status: "SUCCESS",
        ledger: 123,
        returnValue: nativeToScVal(9n, { type: "u64" }),
        resultXdr: { feeCharged: 1234n },
      }),
  };
  const sign = vi.fn(async (encoded: string) => {
    expect(encoded).toBe(prepared.toXDR());
    const t = TransactionBuilder.fromXDR(encoded, Networks.TESTNET);
    t.sign(signer);
    return t.toXDR();
  });
  const result = await new StellarRpcHelper(
    config,
    server as unknown as rpc.Server,
  ).executeContractCall(tx.toXDR(), sign);
  expect(result).toEqual({
    txHash: "confirmed-hash",
    status: "SUCCESS",
    ledger: 123,
    returnValue: 9n,
    feeChargedStroops: "1234",
  });
  expect(server.getTransaction).toHaveBeenCalledTimes(2);
});
it("does not sign after preparation failure or report failed submission as success", async () => {
  const sign = vi.fn(async (s: string) => s);
  const server = {
    prepareTransaction: vi
      .fn()
      .mockRejectedValue(new Error("simulation failed")),
  };
  await expect(
    new StellarRpcHelper(
      config,
      server as unknown as rpc.Server,
    ).executeContractCall(transaction().toXDR(), sign),
  ).rejects.toThrow("simulation failed");
  expect(sign).not.toHaveBeenCalled();
});

it("preserves the locally computed hash when the submission response is lost", async () => {
  const beforeSubmit = vi.fn();
  const tx = transaction();
  const server = {
    prepareTransaction: vi.fn().mockResolvedValue(tx),
    sendTransaction: vi.fn().mockRejectedValue(new Error("connection reset")),
  };
  const expectedHash = Array.from(tx.hash(), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  await expect(
    new StellarRpcHelper(
      { ...config, beforeSubmit },
      server as unknown as rpc.Server,
    ).executeContractCall(tx.toXDR(), async (encoded) => encoded),
  ).rejects.toMatchObject({
    name: "LiquiVaultTransactionError",
    stage: "submission",
    txHash: expectedHash,
    outcomeUnknown: true,
  });
  expect(beforeSubmit).toHaveBeenCalledWith(expectedHash);
  expect(beforeSubmit).toHaveBeenCalledBefore(server.sendTransaction);
});

it("preserves the accepted hash when confirmation is interrupted", async () => {
  const tx = transaction();
  const cause = new Error("connection reset");
  const server = {
    prepareTransaction: vi.fn().mockResolvedValue(tx),
    sendTransaction: vi
      .fn()
      .mockResolvedValue({ status: "PENDING", hash: "accepted-hash" }),
    getTransaction: vi.fn().mockRejectedValue(cause),
  };
  await expect(
    new StellarRpcHelper(
      config,
      server as unknown as rpc.Server,
    ).executeContractCall(tx.toXDR(), async (encoded) => encoded),
  ).rejects.toMatchObject({
    stage: "confirmation",
    txHash: "accepted-hash",
    outcomeUnknown: true,
    cause,
  });
  expect(server.sendTransaction).toHaveBeenCalledTimes(1);
});

it.each(["ERROR", "TRY_AGAIN_LATER"])(
  "does not report submission %s as success",
  async (status) => {
    const tx = transaction();
    const server = {
      prepareTransaction: vi.fn().mockResolvedValue(tx),
      sendTransaction: vi
        .fn()
        .mockResolvedValue({ status, hash: "rejected-hash" }),
      getTransaction: vi.fn(),
    };
    await expect(
      new StellarRpcHelper(
        config,
        server as unknown as rpc.Server,
      ).executeContractCall(tx.toXDR(), async (encoded) => encoded),
    ).rejects.toThrow(`Submission ${status}`);
    expect(server.getTransaction).not.toHaveBeenCalled();
  },
);
it("rejects a failed ledger transaction instead of using simulation output", async () => {
  const tx = transaction();
  const server = {
    prepareTransaction: vi.fn().mockResolvedValue(tx),
    sendTransaction: vi
      .fn()
      .mockResolvedValue({ status: "PENDING", hash: "failed-hash" }),
    getTransaction: vi.fn().mockResolvedValue({ status: "FAILED" }),
  };
  await expect(
    new StellarRpcHelper(
      config,
      server as unknown as rpc.Server,
    ).executeContractCall(tx.toXDR(), async (encoded) => encoded),
  ).rejects.toThrow("Transaction failed: failed-hash");
});

it("encodes both debtor decisions with full-width IDs and decodes the appended states", async () => {
  for (const accept of [true, false]) {
    const args = argsFor(
      sdk.builder.buildOperation(contract, "respond_invoice", [
        signer.publicKey(),
        2n ** 60n,
        accept,
      ]),
    );
    expect(args.map((a) => a.type)).toEqual([
      "scvAddress",
      "scvU64",
      "scvBool",
    ]);
    expect(args[2].value).toBe(accept);
  }
  expect(decodeContractValue({ status: 5 }).status).toBe("Acknowledged");
  expect(decodeContractValue({ status: 6 }).status).toBe("Rejected");
  await expect(
    sdk.invoiceRegistry.getDebtorInvoices(signer.publicKey(), -1),
  ).rejects.toThrow(RangeError);
});

it("encodes dispute IDs, rounds, reasons and resolutions", async () => {
  const id = 2n ** 60n;
  for (const [method, args, types] of [
    ["get_dispute", [id], ["scvU64"]],
    [
      "open_dispute",
      [signer.publicKey(), id, 2],
      ["scvAddress", "scvU64", "scvU32"],
    ],
    [
      "resolve_dispute",
      [signer.publicKey(), id, 1, false],
      ["scvAddress", "scvU64", "scvU32", "scvBool"],
    ],
  ] as const)
    expect(
      argsFor(sdk.builder.buildOperation(contract, method, [...args])).map(
        (a) => a.type,
      ),
    ).toEqual(types);
  expect(decodeContractValue({ status: 7 }).status).toBe("Disputed");
  expect(decodeContractValue({ status: 8 }).status).toBe("Cancelled");
  await expect(
    sdk.builder.buildOpenDisputeTx(signer.publicKey(), id, 0),
  ).rejects.toThrow(RangeError);
  await expect(
    sdk.builder.buildResolveDisputeTx(signer.publicKey(), id, 0, false),
  ).rejects.toThrow(RangeError);
});
