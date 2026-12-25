# Stellar Wave appeal for MoscowDev/LiquiVault

Prepared 25 December 2026. Submission and remaining attempts are unconfirmed.
Use the unified repository entry in the [Drips maintainer dashboard](https://www.drips.network/).

## Appeal text

Please reconsider MoscowDev/LiquiVault for Stellar Wave. Since the November
rejection, we added debtor acceptance before verifier approval, a dispute
process that blocks financing, and a requirement for fresh consent when an
invoice reopens. The contracts, TypeScript SDK and frontend now share one
checkout. Contributors can reproduce the workflow and test both SDK module
formats without a funded wallet.

On 25 December we deployed the updated contracts on Stellar Testnet. In 20
signed transactions, separate operator-controlled accounts funded both
tranches, issued a 10,000 LVTEST invoice, accepted it, verified it, financed
it and repaid it. The pool returned to zero deployed capital. The SDK
independently read the settled invoice and escrow. The hosted app now uses
these contracts and guides users through the new issuer trustline.

The prototype uses a custom Testnet asset. Funding and verification require
operator assistance. Our November independent tester confirmed a wallet
transfer only. We have no independent app session to claim. The contracts
remain pre-audit, and commercial verification stays off-chain.

- Demo https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site
- Receipt https://github.com/MoscowDev/LiquiVault/blob/main/liquivault-contracts/deployments/testnet.json
- Evidence https://github.com/MoscowDev/LiquiVault/blob/main/docs/EVIDENCE.md
- Checks https://github.com/MoscowDev/LiquiVault/actions

## Review notes

Confirm the rejection reason and eligibility on the unified repository entry
before submission. Check the latest workflows and confirm actual maintainer
availability. Record only feedback the participant approved for publication.
The [maintainer guide](https://docs.drips.network/wave/maintainers/participating-in-a-wave/)
describes the appeal process.

## Historical November supporting material

- Session generations and serialized wallet operations guard delayed reads, disconnects and post-write refreshes.
- Integer redemption eligibility explains locks, pause, idle liquidity and junior coverage.
- Eight Chromium scenarios exercise a test-only wallet bridge and real XDR. They do not establish live-extension signing.
- Quote assurance covers 4,096 generated configurations, rounding, conservation, monotonicity and boundary failures. Wire tests cover risk/status combinations; pool checks cover junior and senior losses.
- A read-only SDK planner exposes source/network/sequence, fees and restoration requirements.
- The SDK exposes typed transaction failures with the stage, available hash, contract code and an unknown-outcome flag. The frontend now uses them: failures show the stage and contract code, and an interrupted write shows its hash with a testnet explorer link instead of a success message. Admin XDR and wallet-body checks cover operation encoding and changes to the source, fee, contract, or arguments.
- A clean frontend checkout now installs the pinned public SDK revision through npm. Lint, type checking, 15 unit/component tests, eight browser fixture scenarios, and the static build pass.
- A separate footprint restore confirmed on instrumented localhost before the SDK rebuilt and signed a withdrawal. Both transactions have distinct hashes and ledgers, and the withdrawal balance delta matched. [Separate restoration receipt](gates/archival-recovery-separate-2026-11-19.json)
- Three instrumented-localhost archival runs demonstrate natural expiry, rejected signing without restoration, automatic restoration and withdrawal with exact balance deltas. Fixture timing overrides are recorded; production timing and manual fallback are not proven.

- A fresh isolated Stellar Testnet deployment confirmed 19 transactions, including deposits in both tranches and invoice issuance, authorized verification, factoring and settlement. Deployed capital returned to zero. Read-only Testnet simulations returned `WithdrawalLocked` for both tranches. Nine mocked frontend tests passed. [Run report and signed transaction receipt](https://github.com/MoscowDev/LiquiVault/blob/1026335/docs/gates/testnet-terminal-2026-11-18.md)

- A live session with the Varial wallet (formerly Freighter) on the hosted demo, on 26 November 2026, confirmed deposit, invoice issuance, separate verifier approval, factoring and settlement on Testnet. The wallet extension signed each merchant/LP transaction, and a rejected signature showed "User rejected this request" with no balance change. [Wallet record](gates/wallet-freighter-2026-11-26.json)

See [release evidence](RELEASE_CANDIDATE.md), [recovery receipts](gates/README.md) and [known limitations](KNOWN_LIMITATIONS.md).
