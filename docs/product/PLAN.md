# LiquiVault product month

Day 1 is 16 December 2026. Day 30 is 14 January 2027. Each row spans three days. Start with contracts, integrate SDK and UI on the second day, then verify the workflow and instructions on the third. See [tasks](tasks.json) for dependencies. Estimate one cohesive commit per changed repository, subject to verification.

| Days | Contracts | SDK | App | Overview |
|---|---|---|---|---|
| 1–3 | Reject repeated merchant document hashes|Map registry duplicate error|Explain duplicate submissions|Publish replay limits |
| 4–6 | Require debtor approval before financing|Build debtor approval transaction|Show pending debtor action|Document consent flow |
| 7–9 | Test unauthorized approval and revocation|Decode approval events|Add debtor review screen|Explain role setup |
| 10–12 | Enforce dispute state transitions|Expose dispute transactions|Show disputed status|Publish dispute rules |
| 13–15 | Test settlement during disputes|Read repayment history|Display repayment timeline|Document repayment examples |
| 16–18 | Check pool accounting invariants|Decode pool events|Show pool utilization|Explain pool metrics |
| 19–21 | Test archived invoice recovery|Test packed SDK consumer|Guide missing trustline setup|Verify clean checkout |
| 22–24 | Reproduce verifier lifecycle|Run standalone integration example|Test wallet failure recovery|Record consented independent session |
| 25–27 | Recheck deployment compatibility|Verify API compatibility|Show build revision|Triage tester feedback |
| 28–30 | Build release WASM|Pack release candidate|Build tested release|Summarize release evidence and gaps |

Require regression tests for each behavior and a failure case. Use fresh Testnet deployments for incompatible storage changes. Live sessions require willing participants, funded test wallets and consent. Keep missing evidence open. Record observed failures and retest fixes. No publication or deployment is implied.

## Day 1 record

LV1-0 completed locally in liquivault-contracts at c1688aa54e627e531005168528d5578c993f9502. One planned implementation commit completed. Formatting, cargo test --workspace --locked --offline (30 passed), CI Clippy flags and the invoice_registry release WASM build passed. No deployment. The index covers new records per merchant and exact hash only. SDK and UI handling remain open.

## Days 2–3 record

LV1-1 maps registry error 12 to `DuplicateDocument` in SDK commit f7f92f5. LV1-2 adds local file hashing and duplicate guidance in frontend commit 6f7ae78. LV1-3 covers [duplicate registration and retry limits](../wallet-demo.md). The walkthrough describes expected behavior on an updated registry. Live verification remains open.

## Consent and dispute review, 18 December 2026

Reviewed contracts 92397fb, SDK 9f1e3f6, frontend 6af26e1 and the [wallet walkthrough](../wallet-demo.md) against LV2–LV4.

- LV2 covers debtor acceptance before verification, separate verifier approval before financing, both SDK responses and the merchant's pending state.
- LV3-0 now checks that a merchant cannot reverse acceptance and that a debtor cannot replace acceptance with rejection. A debtor can open a pre-financing dispute. The review screen and role instructions are present.
- LV3-1 remains open. The registry emits a `status` event with the invoice ID and old and new states. The SDK decodes invoice records but lacks an approval event decoder.
- LV4 covers the disputed state, blocked financing, stale resolution rounds, fresh consent after reopening and permanent cancellation. The SDK builders and review screens are present.

Local checks passed for 32 contract tests, 35 SDK tests and 25 frontend tests. The opt-in SDK Testnet check was skipped. No fresh deployment or live wallet session was performed.
