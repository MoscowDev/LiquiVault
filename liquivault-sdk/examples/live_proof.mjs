import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LiquiVaultSDK, RiskTier } from "../dist/index.mjs";
const deployment = JSON.parse(
  readFileSync(
    new URL("../tests/testnet-deployment.json", import.meta.url),
    "utf8",
  ),
);
const sdk = new LiquiVaultSDK({
  network: {
    network: "testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
  },
  contracts: deployment.contracts,
});
if (process.argv.includes("--testnet")) {
  const invoiceId = BigInt(deployment.smokeTest.invoiceId);
  const pool = await sdk.liquidityPool.getPoolState();
  const invoice = await sdk.invoiceRegistry.getInvoice(invoiceId);
  const escrow = await sdk.factoringEscrow.getEscrowRecord(invoiceId);
  assert.equal(pool.usdcToken, deployment.contracts.usdcToken);
  assert.equal(invoice.invoiceId, invoiceId);
  assert.equal(escrow.invoiceId, invoiceId);
  assert.equal(invoice.status, "Settled");
  assert.equal(escrow.status, "Settled");
  assert.equal(escrow.faceValue, invoice.faceValue);
  assert.equal(escrow.merchant, invoice.merchant);
  assert.equal(escrow.debtor, invoice.debtor);
  assert.ok(escrow.settledAt >= escrow.factoredAt && escrow.factoredAt > 0);
  console.log(
    JSON.stringify({
      mode: "Stellar Testnet read-only",
      invoiceId: String(invoiceId),
      status: invoice.status,
      faceValueBaseUnits: String(invoice.faceValue),
      settledAt: escrow.settledAt,
      totalPoolAssetsBaseUnits: String(pool.totalAssets),
    }),
  );
} else {
  const unit = 10_000_000n;
  const now = 1_800_000_000;
  const quote = sdk.factoringEscrow.calculateAlgorithmicDiscount(
    1n,
    100_000n * unit,
    RiskTier.TierB,
    now + 73 * 86400,
    now,
    50,
  );
  const junior = { totalAssets: 50_000n * unit, totalShares: 50_000n * unit };
  const split = sdk.liquidityPool.splitYield(
    quote.totalDiscount,
    1000,
    junior,
    150_000n * unit,
  );
  assert.equal(quote.netPayout, 97_500n * unit);
  assert.equal(split.protocolCut, 250n * unit);
  assert.equal(split.juniorYield, (5625n * unit) / 10n);
  assert.equal(split.seniorYield, (16875n * unit) / 10n);
  const loss = sdk.liquidityPool.splitLoss(60_000n * unit, junior);
  assert.equal(loss.juniorLoss, 50_000n * unit);
  assert.equal(loss.seniorLoss, 10_000n * unit);
  console.log(
    JSON.stringify(
      {
        mode: "offline arithmetic only",
        quote,
        split,
        loss,
        note: "Illustrative configured rates. No real companies, document verification, wallet actions or network execution are implied.",
      },
      (_, value) => (typeof value === "bigint" ? value.toString() : value),
      2,
    ),
  );
}
