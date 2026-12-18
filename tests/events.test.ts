import {
  Contract,
  Keypair,
  StrKey,
  nativeToScVal,
  xdr,
} from "@stellar/stellar-sdk";
import { it, expect } from "vitest";
import { decodeLiquiVaultEvent } from "../src";

const contract = (n: number) => StrKey.encodeContract(Buffer.alloc(32, n));
const contracts = {
  invoiceRegistry: contract(1),
  factoringEscrow: contract(2),
  liquidityPool: contract(3),
  usdcToken: contract(4),
};
const actor = Keypair.random().publicKey();
const account = nativeToScVal(actor, { type: "address" });
const id = nativeToScVal(2n ** 60n, { type: "u64" });
const code = (n: number) => xdr.ScVal.scvU32(n);
const money = (n: number) => nativeToScVal(BigInt(n), { type: "i128" });
const vec = (...values: xdr.ScVal[]) => xdr.ScVal.scvVec(values);
function event(
  source: number,
  name: string,
  topics: xdr.ScVal[],
  value: xdr.ScVal,
) {
  return {
    type: "contract" as const,
    contractId: new Contract(contract(source)),
    topic: [xdr.ScVal.scvSymbol(name), ...topics],
    value,
  };
}
const decode = (input: ReturnType<typeof event>) =>
  decodeLiquiVaultEvent(input, contracts);
it.each([
  [5, "Acknowledged"],
  [6, "Rejected"],
  [7, "Disputed"],
  [8, "Cancelled"],
] as const)("decodes registry state %i", (n, status) => {
  expect(
    decode(
      event(
        1,
        "status",
        [id],
        vec(code(n === 8 ? 7 : n === 7 ? 5 : 0), code(n)),
      ),
    ),
  ).toMatchObject({ invoiceId: 2n ** 60n, status });
});
it("distinguishes verification from consent", () => {
  expect(
    decode(event(1, "verified", [id], vec(account, code(1)))),
  ).toMatchObject({ verifier: actor, riskTier: "TierB" });
});
it("rejects wrong sources, failed calls, unknown states, malformed widths and truncated tuples", () => {
  const good = event(1, "status", [id], vec(code(0), code(5)));
  expect(
    decodeLiquiVaultEvent(
      { ...good, inSuccessfulContractCall: false },
      contracts,
    ),
  ).toBeNull();
  expect(decode({ ...good, contractId: new Contract(contract(4)) })).toBeNull();
  expect(decode({ ...good, value: vec(code(0), code(99)) })).toBeNull();
  expect(decode({ ...good, value: vec(code(0)) })).toBeNull();
  expect(decode(event(1, "status", [code(1)], good.value))).toBeNull();
  expect(decode(event(3, "loss", [], vec(code(1), money(2))))).toBeNull();
});
it("preserves exact amounts and field order across escrow and pool events", () => {
  const triple = vec(money(100), money(9), money(1));
  expect(decode(event(2, "settled", [id, account], triple))).toMatchObject({
    payer: actor,
    faceValue: 100n,
    lpYield: 9n,
    protocolCut: 1n,
  });
  expect(
    decode(
      event(
        2,
        "factored",
        [id, account],
        vec(money(100), money(90), money(10)),
      ),
    ),
  ).toMatchObject({ merchant: actor, netPayout: 90n, totalDiscount: 10n });
  expect(decode(event(2, "default", [id], money(90)))).toMatchObject({
    principal: 90n,
  });
  expect(decode(event(3, "repaid", [account], triple))).toMatchObject({
    principal: 100n,
    lpYield: 9n,
    protocolCut: 1n,
  });
  expect(
    decode(event(3, "allocate", [account], vec(account, money(9)))),
  ).toMatchObject({ recipient: actor, principal: 9n });
  const pair = vec(money(10), money(8));
  expect(decode(event(3, "loss", [], pair))).toMatchObject({
    juniorLoss: 10n,
    seniorLoss: 8n,
  });
  for (const name of ["deposit", "j_deposit"])
    expect(decode(event(3, name, [account], pair))).toMatchObject({
      amount: 10n,
      sharesMinted: 8n,
    });
  for (const name of ["withdraw", "j_withdrw"])
    expect(decode(event(3, name, [account], pair))).toMatchObject({
      amount: 8n,
      sharesBurned: 10n,
    });
});
