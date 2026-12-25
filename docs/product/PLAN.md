# LiquiVault product month

Day 1 is 16 December 2026. Day 30 is 14 January 2027. Each row spans three days. Start with contracts, integrate SDK and UI on the second day, then verify the workflow and instructions on the third. See [tasks](tasks.json) for dependencies. The original repository names in the task log now correspond to directories. See the [roadmap](../ROADMAP.md) for current priorities.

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

## Repayment and pool review, 24 December 2026

Reviewed 409316a (frontend), e34b3b5 (contracts) and eb577d6 (SDK).

- LV3-1 now has SDK coverage for registry status transitions, including approval.
- LV5 covers dispute resolution and settlement balances. The debtor inbox reads the escrow record through the SDK and shows financing and full payment times or a default notice. This is a per-invoice history. See the [repayment example](../wallet-demo.md#repay-a-financed-invoice).
- LV6 includes generated default-loss accounting checks, pool event decoding and utilization on the dashboard and investor page. The [pool example](../wallet-demo.md#check-pool-utilization) explains how to compare the figures.

Passed 33 contract tests, 28 frontend tests and 42 local SDK tests. The separate SDK Testnet test passed a deployed-state read and simulated invoice lookup. No fresh deployment or signed wallet transaction was performed. Live repayment and before-and-after pool balances still need wallet validation.

## Days 19–21 verification

Clone LiquiVault once. Run the commands below in each directory in order,
building the SDK before installing the frontend. Use Node 22.13 or newer,
npm, Git and the Rust toolchain for the contracts. No wallet is required.

| Directory | Commands | What to check |
|---|---|---|
| liquivault-contracts | `cargo test --workspace --locked` | The archive fixture removes and restores the stored value, checks consent and lifetime renewal, then verifies the original invoice. Live network restoration is a separate check. |
| liquivault-sdk | `npm ci`, `npm test`, `npm run test:consumer` | The consumer installs the tarball outside the checkout, compiles TypeScript and runs both ESM and CommonJS entry points. |
| liquivault-frontend | `npm ci`, `npm test`, `npm run typecheck` | Install the local SDK. Check the issuer and changeTrust steps at `/setup#trustline`. A missing trustline and a zero token balance require different actions. |
| Repository root | `node scripts/check-docs.mjs` | Check UTF-8 and relative links across the repository. |

Run `git status --short` afterward. Investigate any generated
tracked changes before recording a pass. The opt-in SDK Testnet test requires
network access and runs separately from this local regression suite.

## Days 22–24 review, 24 December 2026

- LV8-0 passed locally with mocked authorization. The end-to-end contract test
  covers issuance, debtor acceptance, verifier approval, factoring, repayment
  and LP withdrawal. It rejects premature, unauthorized and repeated approval
  and a second settlement. All 34 locked workspace tests passed.
- LV8-1 passed against Stellar Testnet after a network retry. After building
  the SDK, run `node examples/testnet_quote.mjs` and
  `npm run example -- --testnet`. Invoice 1 and its escrow both showed
  Settled for 100,000,000,000 base units. The examples read an existing
  deployment and submitted no transactions.
- LV8-2 passed with a mocked wallet. The 32 frontend tests include rejection
  during signing, failed simulation and submission, disconnect, reconnect
  and a successful retry. Unknown confirmation outcomes remain separate.
- LV8-3 remains open. The [November transfer](../gates/independent-wallet-transfer-2026-11-28.json)
  covers wallet transfers only. Use the [session worksheet](../SESSION_WORKSHEET.md)
  to record a new independent app attempt with permission to publish.
