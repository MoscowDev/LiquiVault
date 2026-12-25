# @liquivault/sdk

[![CI](https://github.com/MoscowDev/LiquiVault/actions/workflows/sdk.yml/badge.svg)](https://github.com/MoscowDev/LiquiVault/actions/workflows/sdk.yml)
[MIT license](LICENSE)

TypeScript clients for LiquiVault's experimental Stellar Soroban contracts. Requires Node.js 22.13+ for the documented tooling. Testnet demonstrations use a custom test token, not Circle-issued USDC.

## Install and verify

### Read-only preparation planning

`await sdk.rpc.planContractCall(unsignedXdr)` simulates one invocation and returns the configured network/RPC, source/sequence, simulated ledger, minimum resource-fee estimate and restoration keys. Its mode is `normal`, `automatic-restoration` or `manual-restoration-required`. The last mode returns no prepared invocation; a manual recovery planner/executor remains unfinished. Plans neither sign nor submit and become stale as network state or account sequences change. Fees include normal rent/restoration charges and are estimates, not a spending guarantee.

`npm test -- tests/restoration.test.ts` covers normal preparation, Protocol 23 restore-list preservation, a manual preamble and simulation failure using real XDR structures. Separately, `examples/archival-recovery.mjs` verifies real expiry, rejected signing and confirmed automatic restoration/withdrawal against an instrumented localhost fixture. Run it through the [contracts recovery runner](https://github.com/MoscowDev/LiquiVault/blob/main/liquivault-contracts/docs-local-integration.md). Its shortened timing constants and local hashes are explicitly recorded; it does not claim production-WASM timing or manual-recovery coverage.

```sh
git clone https://github.com/MoscowDev/LiquiVault.git
cd LiquiVault/liquivault-sdk
npm ci
npm run typecheck
npm test
npm run build
npm run example
npm audit
```

Installation builds `dist/` through `prepare`. Bundles support ESM/CommonJS and include declarations. The frontend installs this local SDK using `file:../liquivault-sdk`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Transaction failures

RPC wallet operations expose `LiquiVaultTransactionError` with a `stage` and an optional transaction hash or simulation contract code. When `outcomeUnknown` is true, look up the reported hash before retrying. An interrupted submission or confirmation can still settle on-chain.

## Separate footprint restoration

Use `rpc.prepareFootprintRestoration(unsignedInvocationXdr)` to simulate an unsigned same-account restore and show its total fee and restoration keys. With explicit wallet approval, call `rpc.executeFootprintRestoration(plan, signTransaction)`. After confirmation, rebuild the original invocation with a fresh sequence and request a separate signature for it. If confirmation is interrupted, look up the restore hash before attempting another write.

## Read and preview

```ts
import { LiquiVaultSDK } from '@liquivault/sdk';

const sdk = new LiquiVaultSDK({
  network: {
    network: 'testnet',
    rpcUrl: 'https://soroban-testnet.stellar.org',
    horizonUrl: 'https://horizon-testnet.stellar.org',
    networkPassphrase: 'Test SDF Network ; September 2015',
  },
  contracts: deployment.contracts, // Load the published testnet JSON record.
});
const pool = await sdk.liquidityPool.getPoolState();
const invoice = await sdk.invoiceRegistry.getInvoice(1n);
// Only use an unexpired invoice when requesting its current quote:
const quote = await sdk.factoringEscrow.previewFactoringQuote(invoice.invoiceId);
```

After `npm run build`, use `npm run example` for offline arithmetic or
`npm run example -- --testnet` to read the deployed pool and compare the
settled smoke-test invoice with its escrow record. The command checks the
token, invoice ID, parties, amount, status and timestamp order. For a quote
preview run `node examples/testnet_quote.mjs`. Neither example signs or
submits a transaction.

## Signed writes

```ts
import { RiskTier } from '@liquivault/sdk';

const wallet = await sdk.wallet.connect();
const sign = (xdr: string) => sdk.wallet.signTransaction(xdr, wallet.publicKey);
const result = await sdk.invoiceRegistry.createInvoice({
  merchant: wallet.publicKey,
  debtor: debtorPublicKey,
  faceValue: 100_0000000n, // 100 test tokens, seven decimals.
  maturityTimestamp: Math.floor(Date.now() / 1000) + 86400 * 30,
  metadataHash: sdk.invoiceRegistry.computeMetadataHash({ invoiceNumber: 'EXAMPLE-001' }),
  invoiceNumber: 'EXAMPLE-001',
  riskTier: RiskTier.TierB,
}, sign);
console.log(result.txHash, result.ledger, result.returnValue);
```

The source must be funded. Minting creates `Issued`. On a fresh deployment with debtor review, call `sdk.invoiceRegistry.getDebtorInvoices(debtor, offset)` to list up to ten IDs newest first. Inspect each with `getInvoice(id)`. The debtor signs `respondInvoice(debtor, id, accept, signTransaction)` once per review cycle. Rejection is final. Acceptance requires a separate verifier/admin to approve before financing. The SDK fetches the source sequence, builds a real Stellar transaction, prepares footprint/auth/resource fees, asks the wallet to sign, validates the body and polls for confirmation. `PENDING` is not success. A failed ledger transaction raises an error. Inspect any reported hash before retrying a timeout or interrupted confirmation. Serialize writes from the same source account, including writes from other tabs/tools.

## Types and limitations

Invoice IDs and maturity values encode as `u64`; token values/shares as `i128`; risk tiers as `u32`; rate fields use symbol keys. Contract records decode to camelCase. IDs and amounts stay bigint; timestamps become JS numbers. Settlement returns `[lpYield, protocolCut]`; verification returns void.

`calculateAlgorithmicDiscount` is an offline estimate using explicitly supplied/default rates. Use the contract preview for current pricing. `splitYield` requires senior assets as its fourth argument and caps junior yield by capital share. Withdraw previews estimate arithmetic/liquidity and do not authorize withdrawal or bypass the 24-hour lock.

Reads use real RPC simulation, not a custom RPC method. They do not persist state or renew rent. A custom official `rpc.Server` can be supplied for tests/integration; the removed JSON transport/decodeEnvelope format was not a network transaction. On modern protocols, official preparation can include automatic restoration in the invocation. A dedicated manual-restoration planner/rent keeper, historical indexing, SEP-10 authentication orchestration and SEP-24 are not implemented. See the [current storage guidance](https://github.com/MoscowDev/LiquiVault/blob/main/docs/storage.md).

Metadata objects use recursively sorted JSON keys and preserve array order; strings are hashed verbatim. Non-finite/non-JSON values are rejected. This is a deterministic encoding, not a claim of RFC canonicalization. Additional address authorizations (such as the new admin in a role transfer) need appropriate signing coordination; a single source-wallet signature does not automatically authorize a second address.

## Live test

```sh
LIQUIVAULT_TESTNET=1 npm test -- tests/testnet.test.ts
```

PowerShell: `$env:LIQUIVAULT_TESTNET='1'; npm test -- tests/testnet.test.ts`. This reads the fixture deployment and prepares an unsigned mint with actual resource/auth data. It never signs or submits. Testnet resets/archival must fail visibly. Signed deployment evidence is maintained in the [contracts record](https://github.com/MoscowDev/LiquiVault/blob/main/liquivault-contracts/deployments/testnet.json).

[Architecture](https://github.com/MoscowDev/LiquiVault/blob/main/docs/architecture.md) | [Security](SECURITY.md) | [Evidence](https://github.com/MoscowDev/LiquiVault/blob/main/docs/EVIDENCE.md)

### Pre-financing disputes

Use `sdk.invoiceRegistry.openDispute(debtor, id, reason, sign)` before factoring. Public reasons are 1 for amount or currency, 2 for terms, 3 for document mismatch and 4 for other. Inspect `getDispute(id)`, then pass its round to `resolveDispute(caller, id, round, cancel, sign)`. Only a separate verifier or admin can resolve. Set cancel to true for permanent cancellation or false for a new consent cycle.
## Reading contract events

Pass each parsed Stellar RPC event and the configured contract addresses to `decodeLiquiVaultEvent`. It returns a typed event or `null` for unsupported topics, unrelated contracts, failed calls or malformed fields.

```ts
import { decodeLiquiVaultEvent } from "@liquivault/sdk";

for (const event of response.events) {
  const entry = decodeLiquiVaultEvent(event, sdk.config.contracts);
  if (entry?.name === "status") {
    console.log(entry.invoiceId, entry.previous, entry.status);
  } else if (entry?.name === "settled") {
    console.log(entry.invoiceId, entry.payer, entry.faceValue);
  }
}
```

Debtor decisions use `status`. Verifier approval has a separate `verified` event. Escrow events cover financing, settlement and default. Pool events cover both tranches, allocation, repayment and losses. Invoice IDs and token amounts remain bigint values in contract units. RPC history is limited by provider retention. Use `sdk.factoringEscrow.getEscrowRecord(invoiceId)` to check current repayment state.
