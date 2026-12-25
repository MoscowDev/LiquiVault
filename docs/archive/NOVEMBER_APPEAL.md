# November 2026 appeal evidence

Historical context for the [current application](../WAVE_APPLICATION.md).

- Session generations and serialized wallet operations guard delayed reads, disconnects and post-write refreshes.
- Integer redemption eligibility explains locks, pause, idle liquidity and junior coverage.
- Eight Chromium scenarios exercise a test-only wallet bridge and real XDR. They do not establish live-extension signing.
- Quote assurance covers 4,096 generated configurations, rounding, conservation, monotonicity and boundary failures. Wire tests cover risk/status combinations; pool checks cover junior and senior losses.
- A read-only SDK planner exposes source/network/sequence, fees and restoration requirements.
- The SDK exposes typed transaction failures with the stage, available hash, contract code and an unknown-outcome flag. The frontend now uses them: failures show the stage and contract code, and an interrupted write shows its hash with a testnet explorer link instead of a success message. Admin XDR and wallet-body checks cover operation encoding and changes to the source, fee, contract, or arguments.
- A clean frontend checkout now installs the pinned public SDK revision through npm. Lint, type checking, 15 unit/component tests, eight browser fixture scenarios, and the static build pass.
- A separate footprint restore confirmed on instrumented localhost before the SDK rebuilt and signed a withdrawal. Both transactions have distinct hashes and ledgers, and the withdrawal balance delta matched. [Separate restoration receipt](../gates/archival-recovery-separate-2026-11-19.json)
- Three instrumented-localhost archival runs demonstrate natural expiry, rejected signing without restoration, automatic restoration and withdrawal with exact balance deltas. Fixture timing overrides are recorded; production timing and manual fallback are not proven.

- A fresh isolated Stellar Testnet deployment confirmed 19 transactions, including deposits in both tranches and invoice issuance, authorized verification, factoring and settlement. Deployed capital returned to zero. Read-only Testnet simulations returned `WithdrawalLocked` for both tranches. Nine mocked frontend tests passed. [Run report and signed transaction receipt](https://github.com/MoscowDev/LiquiVault/blob/1026335/docs/gates/testnet-terminal-2026-11-18.md)

- A live session with the Varial wallet (formerly Freighter) on the hosted demo, on 26 November 2026, confirmed deposit, invoice issuance, separate verifier approval, factoring and settlement on Testnet. The wallet extension signed each merchant/LP transaction, and a rejected signature showed "User rejected this request" with no balance change. [Wallet record](../gates/wallet-freighter-2026-11-26.json)

See [release evidence](RELEASE_CANDIDATE.md), [recovery receipts](../gates/README.md) and [known limitations](../KNOWN_LIMITATIONS.md).
