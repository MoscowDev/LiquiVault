# Testnet readiness

Reviewed 31 December 2026. The Protocol 30 contracts are deployed on Testnet, the lifecycle receipt is verified, and the existing public Site is updated to Site version 4 with the current manifest.

| Area | Verified evidence | Remaining limitation |
| --- | --- | --- |
| Contracts | Soroban SDK 30.1.0, 36 passing tests, Clippy and three Stellar CLI 30.1.0 WASM builds | No professional security audit; Testnet only |
| SDK | 42 offline tests, typecheck, package and consumer checks, compiled-WASM spec checks; live Testnet integration passed | Community review remains welcome |
| Frontend | Typecheck, 37 tests, eight controlled-wallet tests; Site typecheck, tests and production export passed | CLI-signed lifecycle does not represent a fresh user wallet session |
| Testnet | 20 new transactions independently checked, invoice settled and deployed capital returned to zero | Test assets and operator-controlled identities |
| Public release | Implementation and documentation PRs merged; `v0.1.0-testnet.1` published | No independent PR review claimed |
| Live application | Existing public URL updated to Site version 4 and `/setup` checked against the new manifest | Browser wallet confirmation remains user-controlled |

## Recheck local evidence

From the repository root run `node scripts/check-docs.mjs`, `node scripts/check-appeal-gates.mjs`, `node --test scripts/check-appeal-gates.test.mjs` and `node liquivault-contracts/scripts/verify-deployment.mjs`. The deployment verifier validates the current Protocol 30 receipt and its saved transaction evidence.

No independent audit, legal invoice validation, production readiness or Wave decision is claimed. See [known limitations](KNOWN_LIMITATIONS.md) and [Protocol 30 evidence](PROTOCOL_30.md).
