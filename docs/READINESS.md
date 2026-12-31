# Testnet readiness

Reviewed 31 December 2026 at local revision 80e4278. The Protocol 30 candidate builds locally. It has not been deployed or published. The hosted application and signed receipt still refer to the December 25 contracts.

| Area | Verified locally | Still required |
| --- | --- | --- |
| Contracts | SDK 30.1.0, 36 passing tests, Clippy, three CLI 30.1.0 WASM builds | Fresh Testnet deployment and transaction verification |
| SDK | 42 offline tests, typecheck, package build and consumer checks. Six compiled-WASM argument checks pass. One live integration test read the old deployment and prepared an unsigned simulation. | Rerun live integration test against fresh contract IDs |
| Frontend | Typecheck, 37 tests, production export and eight controlled-wallet browser tests | Sync fresh deployment, exercise Freighter and publish verified replacement |
| Historical evidence | All 20 December transaction hashes checked against Horizon | New deployment receipt and lifecycle transactions |
| Documentation | 63 Markdown files pass encoding and relative-link validation | Publish the candidate revision and evidence |
| Release | v0.1.0-testnet.1 package prepared locally | Authorized remote tag and release |

## Recheck local evidence

From the repository root run node scripts/check-docs.mjs, node scripts/check-appeal-gates.mjs, node --test scripts/check-appeal-gates.test.mjs and node liquivault-contracts/scripts/verify-deployment.mjs. The deployment verifier describes the saved December receipt.

No independent audit, legal invoice validation, production readiness or Wave decision is claimed. See [known limitations](KNOWN_LIMITATIONS.md) and [Protocol 30 evidence](PROTOCOL_30.md).
