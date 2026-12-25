# Product roadmap and contributor opportunities

The [December release](RELEASE_CANDIDATE.md) covers debtor consent, dispute resolution, financing and settlement on Stellar Testnet. Priorities below are proposed work. Dates, assignments and rewards are unconfirmed.

## Priorities

| Order | Outcome | Evidence of completion |
| --- | --- | --- |
| 1 | Validate the current app with an independent tester | A consented report identifies the build, actual steps, blockers and follow-up. A failed setup is useful evidence. |
| 2 | Make releases traceable | The hosted setup page identifies its frontend revision and deployment ID. A check detects mismatches with the published receipt. |
| 3 | Improve recovery from interrupted payments | An interrupted session can recover a submitted hash and identify the final outcome before offering another payment. |
| 4 | Prepare the next release | A clean checkout reproduces the WASM builds, packed SDK checks, browser scenarios and a signed Testnet receipt. |

Production use would require independent security review, operational controls and legal work beyond this roadmap. See [limitations](KNOWN_LIMITATIONS.md).

## Pick a contribution

| Suggested task | Where to start | Acceptance check |
| --- | --- | --- |
| First contribution · Test the five-minute tour | [Quick start](QUICKSTART.md) | Verify each link and label from a fresh browser profile. Report the first unexpected result and suggest a precise correction. |
| Frontend · Show build provenance | [Setup page](../liquivault-frontend/app/setup/page.tsx) | Display the build revision and deployment ID using public metadata. Cover missing metadata without displaying a guessed value. |
| SDK · Document the release example | [Live example](../liquivault-sdk/examples/live_proof.mjs) | Add a tested explanation of stale deployment IDs, unavailable RPC and unexpected escrow state. Preserve offline mode. |
| Contracts · Check lifecycle events | [Escrow tests](../liquivault-contracts/contracts/factoring_escrow/src/test.rs) | Assert event order, invoice ID and amount across a successful financing and repayment. Check the effects of rejected calls. |

Check [open issues](https://github.com/MoscowDev/LiquiVault/issues) for overlapping work. If a task has no issue, propose its scope before starting. Follow [CONTRIBUTING](../CONTRIBUTING.md) for local checks. Report sensitive findings through the [security policy](SECURITY.md).

The [product work log](product/PLAN.md) records earlier milestones. The [archived backlog](archive/wave/README.md) preserves the original issue numbers.
