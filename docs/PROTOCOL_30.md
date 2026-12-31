# Protocol 30 review, 31 December 2026

## Appeal text

Please reconsider [LiquiVault](https://github.com/MoscowDev/LiquiVault), a Testnet invoice financing prototype for merchants, debtors, independent verifiers and liquidity providers. The previous review flagged the outdated Soroban SDK and lacked executed test results. We consolidated three component repositories into one project with 99 commits at the reviewed baseline. We upgraded all three Rust contracts from 21.7.7 to 30.1.0 locally, ran 36 passing contract tests and built three WASM artifacts with Stellar CLI 30.1.0. The JavaScript SDK read all three specifications and checked six transaction argument layouts.

The earlier [Testnet proof](../liquivault-contracts/deployments/testnet.json) records 20 signed transactions including acceptance, verification, financing and settlement. We rechecked their hashes, ledgers, sources and success against Horizon. The upgraded artifacts still need a fresh signed deployment and publication. The [hosted demo](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) uses the earlier contracts. We welcome independent review through the [contribution guide](../CONTRIBUTING.md). No professional security audit or independent PR approval is claimed.

## Evidence boundaries

| Check | Before | Local candidate |
| --- | --- | --- |
| Rust | SDK 21.7.7, 34 tests | SDK 30.1.0, 13 escrow, 9 registry and 14 pool tests passed |
| Contract build | Direct cargo rustc | CLI 30.1.0, Rust 1.99.1, [three hashes](../CHANGELOG.md) |
| Network | December 25 signed proof | No fresh transactions |
| Distribution | No GitHub releases | Unpublished v0.1.0-testnet.1 |

The [Testnet Horizon root](https://horizon-testnet.stellar.org/) and Testnet RPC reported protocol 30. [Public Horizon](https://horizon.stellar.org/) also reported 30. [Stellar's release notes](https://github.com/stellar/rs-soroban-sdk/releases/tag/v30.1.0) require CLI 30 or newer. See [crates.io](https://crates.io/crates/soroban-sdk/30.1.0), [build target](https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup) and [event formats](https://docs.rs/soroban-sdk/30.1.0/soroban_sdk/attr.contractevent.html). Typed events use vector data for tuples and single values for scalars or void. Storage keys and public functions were retained.

The installed Stellar JS SDK 17.4.0 supports the required specification and XDR operations. [17.5.0](https://github.com/stellar/js-stellar-sdk/releases/tag/v17.5.0) adds inspection helpers. The existing handwritten clients remain in use. [Compiled specification check](../liquivault-sdk/scripts/check-wasm.mjs) covers six calls including large u64 and i128 values. SDK type checking, package build, ESM and CommonJS consumers passed. All 42 offline tests passed. The separate Testnet test passed against the old invoice and prepared an unsigned simulation. Frontend type checking, build and 37 tests passed. Browser tests use controlled wallet responses.

## Reviewer index

- [Public baseline](https://github.com/MoscowDev/LiquiVault/tree/6881f639a266cdd0a10c5a6c3b8f06db54823e00), local contract revision `4518c5e2e83d5f0e91862bcd503b8872c52ca61b`, local app revision `dabca52a091da396226ad6acbdbc58a977872c5c`.
- [Registry](../liquivault-contracts/contracts/invoice_registry/src/lib.rs) and [tests](../liquivault-contracts/contracts/invoice_registry/src/test.rs), [pool](../liquivault-contracts/contracts/liquidity_pool/src/lib.rs) and [tests](../liquivault-contracts/contracts/liquidity_pool/src/test.rs), [escrow](../liquivault-contracts/contracts/factoring_escrow/src/lib.rs) and [tests](../liquivault-contracts/contracts/factoring_escrow/src/test.rs).
- Previous CI runs for [contracts](https://github.com/MoscowDev/LiquiVault/actions/runs/52089100584), [SDK](https://github.com/MoscowDev/LiquiVault/actions/runs/52089100639), [frontend](https://github.com/MoscowDev/LiquiVault/actions/runs/52089100623) and [docs](https://github.com/MoscowDev/LiquiVault/actions/runs/52089100532). Candidate CI has not run remotely.
- GitHub reported zero open issues, zero open PRs, zero [merged PRs](https://github.com/MoscowDev/LiquiVault/pulls?q=is%3Apr+is%3Amerged) and zero [releases](https://github.com/MoscowDev/LiquiVault/releases). A merge commit alone does not demonstrate review.

### December 25 only

- usdcToken `CDN2U4UCDFKIGLUAEN6NX2WNVFOTVC6TVWVLAATNTGVS3BMQ2VMCJGO4`
- invoiceRegistry `CDQWDBJ2H7BAS4DDCQBPHBGWUAGNFKO2FTZ7BT7A7IRRFOQGSBVE7DHB`
- liquidityPool `CDEJYRAVEAC2XFGTFRLDTROJPRI77KJZA3E3NEDDC3MF64GNHKDDHZEY`
- factoringEscrow `CCNQW6HDAGGUBI5DNWEWR5VVKEYVNOVATQGTHAQPIF3MBHNBOUO7QLON`

| Step | Ledger | Horizon transaction |
| --- | ---: | --- |
| deploy-test-asset | 6434450 | [42417ac21aee5f4576fd4d003befbe83a67ad21ad6df0941c5d349b6e819a38b](https://horizon-testnet.stellar.org/transactions/42417ac21aee5f4576fd4d003befbe83a67ad21ad6df0941c5d349b6e819a38b) |
| trust-treasury | 6434451 | [bee210fbe59f901223a3d8525813680be2a57103dad157a904534821f1d1220d](https://horizon-testnet.stellar.org/transactions/bee210fbe59f901223a3d8525813680be2a57103dad157a904534821f1d1220d) |
| trust-merchant | 6434453 | [3855be69341ca69dcd817f18a1c470d651d7279689b364c6c6520ae9e0914af0](https://horizon-testnet.stellar.org/transactions/3855be69341ca69dcd817f18a1c470d651d7279689b364c6c6520ae9e0914af0) |
| trust-debtor | 6434455 | [bbf64c002c99657ccf47ee9ef867b2c21f0eda845fb14296bd7678d1d4d60864](https://horizon-testnet.stellar.org/transactions/bbf64c002c99657ccf47ee9ef867b2c21f0eda845fb14296bd7678d1d4d60864) |
| trust-lp | 6434457 | [8488c412f0c91972b60d997c2841b5bb7f7759d0a0018bc99b0a0aba5b35a3f3](https://horizon-testnet.stellar.org/transactions/8488c412f0c91972b60d997c2841b5bb7f7759d0a0018bc99b0a0aba5b35a3f3) |
| mint-lp-tokens | 6434460 | [d055009d41f2b0ab90decf956b05ca8dbfb346be7c6d0df68e30f72cd9d3ab62](https://horizon-testnet.stellar.org/transactions/d055009d41f2b0ab90decf956b05ca8dbfb346be7c6d0df68e30f72cd9d3ab62) |
| mint-debtor-tokens | 6434462 | [7d31745939e6e0e3b937744ca68cae774c8bad2aa3ea76993743bc9665655549](https://horizon-testnet.stellar.org/transactions/7d31745939e6e0e3b937744ca68cae774c8bad2aa3ea76993743bc9665655549) |
| deploy-invoice_registry | 6434468 | [4096575d456b801090106a0e46f193bda2829ee6f15d18a9729dff7ffc2c298e](https://horizon-testnet.stellar.org/transactions/4096575d456b801090106a0e46f193bda2829ee6f15d18a9729dff7ffc2c298e) |
| deploy-liquidity_pool | 6434472 | [db393b1481a4eaa00dced3bfd069ccbafb2b604f7fb2fdcf0f2d755609d25f1c](https://horizon-testnet.stellar.org/transactions/db393b1481a4eaa00dced3bfd069ccbafb2b604f7fb2fdcf0f2d755609d25f1c) |
| deploy-factoring_escrow | 6434477 | [e5e5722afdd4b3895e27f0e0a00f78ed9e763caaacbbfddbc0350aafb9ef93c6](https://horizon-testnet.stellar.org/transactions/e5e5722afdd4b3895e27f0e0a00f78ed9e763caaacbbfddbc0350aafb9ef93c6) |
| initialize-registry | 6434481 | [b322c3db030bbbbaece13d77a3354f35227bf0b16bdc6e75e4f7b1eccb97be56](https://horizon-testnet.stellar.org/transactions/b322c3db030bbbbaece13d77a3354f35227bf0b16bdc6e75e4f7b1eccb97be56) |
| initialize-pool | 6434484 | [2b994b6392da850f5652ee9a7ea5b3e2b7bc7a1042e8e65f1fd704a907b7a87d](https://horizon-testnet.stellar.org/transactions/2b994b6392da850f5652ee9a7ea5b3e2b7bc7a1042e8e65f1fd704a907b7a87d) |
| initialize-escrow | 6434486 | [7d22418a39596c51d92257e49d3c7093dcbdce8776c5bd5d6e53979941b240c1](https://horizon-testnet.stellar.org/transactions/7d22418a39596c51d92257e49d3c7093dcbdce8776c5bd5d6e53979941b240c1) |
| deposit-senior | 6434488 | [a8f03c8c0154018eef7f23856f78dc6da7bd9e0e0bba06506b903ecc08b5a55b](https://horizon-testnet.stellar.org/transactions/a8f03c8c0154018eef7f23856f78dc6da7bd9e0e0bba06506b903ecc08b5a55b) |
| deposit-junior | 6434491 | [ab1a97f7a7d4d6162ab45cfa75c7228558be467aa837b93cd7cc943b896aeb4a](https://horizon-testnet.stellar.org/transactions/ab1a97f7a7d4d6162ab45cfa75c7228558be467aa837b93cd7cc943b896aeb4a) |
| mint-invoice | 6434496 | [3dcebe0b6afe284d1f4e218c207880b1bef2f6a88fc4c0c32f35e33ce6599783](https://horizon-testnet.stellar.org/transactions/3dcebe0b6afe284d1f4e218c207880b1bef2f6a88fc4c0c32f35e33ce6599783) |
| acknowledge-invoice | 6434498 | [34eee0aefc02595c1967151c8dc7e4ed5d72613613a235f2a08e639528b9c106](https://horizon-testnet.stellar.org/transactions/34eee0aefc02595c1967151c8dc7e4ed5d72613613a235f2a08e639528b9c106) |
| verify-invoice | 6434500 | [d4a9df5a9471f917637c035e6f18d99b7d864aea5ad7d27228c72dc7edb89043](https://horizon-testnet.stellar.org/transactions/d4a9df5a9471f917637c035e6f18d99b7d864aea5ad7d27228c72dc7edb89043) |
| factor-invoice | 6434502 | [ff33b5cbc28ef071af6413487ce9e52ec95f96bc1817d212ad6122ea02ee1b4f](https://horizon-testnet.stellar.org/transactions/ff33b5cbc28ef071af6413487ce9e52ec95f96bc1817d212ad6122ea02ee1b4f) |
| settle-invoice | 6434504 | [9fff0f3b0678fee51e8e6be98f696868ad50fda9f57e0ac8d9a06cad08dac8cd](https://horizon-testnet.stellar.org/transactions/9fff0f3b0678fee51e8e6be98f696868ad50fda9f57e0ac8d9a06cad08dac8cd) |

## Reproduce the candidate

Run the [contract checks](../liquivault-contracts/README.md), then from the root use Node 22.20.0 and npm.

```sh
npm ci --prefix liquivault-sdk
node liquivault-sdk/scripts/check-wasm.mjs
npm test --prefix liquivault-sdk
npm ci --prefix liquivault-frontend
npm run build --prefix liquivault-frontend
```

For a read-only SDK example in the SDK directory, use the checked-in receipt and a built package.

```js
import { LiquiVaultSDK } from "./dist/index.mjs";
import deployment from "./tests/testnet-deployment.json" with { type: "json" };
const sdk = new LiquiVaultSDK({
  contracts: deployment.contracts,
  network: {
    network: "testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
  },
});
console.log(await sdk.invoiceRegistry.getInvoice(1n));
```

### After explicit Testnet approval

Run from the clean repository root in PowerShell. The first command selects this workstation's verified CLI. Elsewhere install CLI 30.1.0 on PATH and omit that line. Use a unique run ID. The runner creates isolated identities, requests Friendbot funding and signs with CLI aliases. Never publish the config directory. Separate initialization transactions leave a first-initializer race. Use valueless test assets only and abandon any deployment with unexpected configuration. If interrupted, inspect the in-flight checkpoint and chain before retrying.

```powershell
$env:STELLAR = (Resolve-Path .stellar/cli30/stellar.exe).Path
node liquivault-contracts/scripts/deploy-testnet.mjs p30-20261231-01
if ($LASTEXITCODE) { throw 'Inspect the Testnet checkpoint' }
node liquivault-contracts/scripts/verify-deployment.mjs
if ($LASTEXITCODE) { throw 'Receipt validation failed' }
node scripts/check-release.mjs --wasm
if ($LASTEXITCODE) { throw 'Artifact mismatch' }
node scripts/sync-deployment.mjs
if ($LASTEXITCODE) { throw 'Check contract defaults' }
$env:LIQUIVAULT_TESTNET='1'
npm test --prefix liquivault-sdk
npm run build --prefix liquivault-sdk
npm run build --prefix liquivault-frontend
```

Check each exit code before publication. Run the [wallet demo](wallet-demo.md) with Testnet Freighter. The issuer and all addresses must match the new manifest. Keep the old host available.

### Vercel and GitHub

After authorization import the monorepo in Vercel. Select Other, root `liquivault-frontend`, include files outside the root, Node 22, install `npm ci --prefix ../liquivault-sdk && npm ci`, build `npm run build`, output `out`. Copy only the eight public network and contract settings from the synchronized [example](../liquivault-frontend/.env.example). Check /setup against the SHA and manifest, then verify dashboard balances and wallet network rejection before switching the homepage. Never put signing keys in the build.

Proposed description for GitHub — LiquiVault provides Testnet invoice factoring with independent verification, Soroban escrow and senior and junior liquidity pools on Stellar. Suggested topics include stellar, soroban, defi, rwa, invoice-factoring, rust, smart-contracts, typescript, nextjs and liquidity-pool.

## Four-minute recording

- **0:00–0:35** Explain why merchants need advances and how the debtor and verifier participate. Show the three contract directories and pinned SDK.
- **0:35–1:10** Show the test summary, WASM hashes and the candidate changelog. Call it unpublished. Show the live setup page and explain which deployment it uses.
- **1:10–2:15** Open the December receipt and show both deposits, invoice 1, its merchant commitment, debtor acknowledgment and independent verification. Use the linked signed transactions. A fresh interactive run requires each role to review and sign in Freighter.
- **2:15–3:20** Show the 10,000 LVTEST face amount and 9,785.6200216 advance. Open the settlement at ledger 6434504. Show 192.9419806 LP yield, 21.4379978 treasury cut and zero deployed capital. Explain the junior-first default test separately.
- **3:20–4:00** Show the reviewer index and outstanding fresh deployment and release. No claim of legal ownership, enforceable off-chain repayment or audited safety.
