See the [December 31 migration review](PROTOCOL_30.md) for newer local results. The December 25 evidence below describes the previous deployment.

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

See the [November appeal evidence](archive/NOVEMBER_APPEAL.md) for earlier work.
