import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contract, nativeToScVal } from "@stellar/stellar-sdk";

const roles = JSON.parse(
  readFileSync(new URL("../tests/testnet-deployment.json", import.meta.url)),
).accounts;
const id = 2n ** 63n + 1n;
const amount = 2n ** 80n;
const address = (value) => [value, "address"];
const invoice = [id, "u64"];
const deposit = {
  provider: address(roles.liquidityProvider),
  amount: [amount, "i128"],
};

async function check(name, eventCount, calls) {
  const wasm = readFileSync(
    new URL(
      "../../liquivault-contracts/target/wasm32v1-none/release/" +
        name +
        ".wasm",
      import.meta.url,
    ),
  );
  assert.ok(WebAssembly.validate(wasm));
  const spec = await contract.Spec.fromWasm(wasm);
  assert.equal(spec.events().length, eventCount);
  for (const [method, fields] of Object.entries(calls)) {
    const args = Object.fromEntries(
      Object.entries(fields).map(([key, [value]]) => [key, value]),
    );
    const encoded = spec.funcArgsToScVals(method, args);
    const expected = Object.values(fields).map(([value, type]) =>
      nativeToScVal(value, { type }),
    );
    assert.deepEqual(encoded, expected, method);
  }
  console.log(name, spec.funcs().length, "functions,", eventCount, "events");
}

await check("invoice_registry", 7, {
  get_invoice: { invoice_id: invoice },
  respond_invoice: {
    debtor: address(roles.debtor),
    invoice_id: invoice,
    accept: [true, "bool"],
  },
});
await check("liquidity_pool", 8, { deposit, deposit_junior: deposit });
await check("factoring_escrow", 7, {
  factor_invoice: { merchant: address(roles.merchant), invoice_id: invoice },
  settle_invoice: { payer: address(roles.debtor), invoice_id: invoice },
});
