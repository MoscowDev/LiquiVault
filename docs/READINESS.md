# Testnet readiness

Reviewed 25 December 2026 against [cc685c3](https://github.com/MoscowDev/LiquiVault/commit/cc685c3357ddbab2ec01b62ca6b9961941c7c52a). The [public demo](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) is ready for Testnet evaluation. Use synthetic invoices only.

| Area | Verified | Remaining work |
| --- | --- | --- |
| Contracts | [CI](https://github.com/MoscowDev/LiquiVault/actions/runs/51788119025) and a [20-transaction deployment](../liquivault-contracts/deployments/testnet.json) passed. | Exercise the new contracts with independent wallets. |
| SDK | [CI](https://github.com/MoscowDev/LiquiVault/actions/runs/51788119104), ESM and CommonJS consumer tests, and a live settled invoice read passed. | Verify compatibility when changing transaction builders. |
| Frontend | [CI](https://github.com/MoscowDev/LiquiVault/actions/runs/51788118925) passed. The deployed build contains the new issuer and contract IDs. | Record a December wallet session including rejection and recovery. |
| Documentation | [Release checks](https://github.com/MoscowDev/LiquiVault/actions/runs/51788118974) passed. | Check the [latest workflows](https://github.com/MoscowDev/LiquiVault/actions) for changes since release. |
| Independent use | A tester returned LVTEST in [November](gates/independent-wallet-transfer-2026-11-28.json). | Obtain permission to publish an independent app walkthrough. |
| Wave | An [appeal draft](WAVE_APPLICATION.md) is available. | The maintainer must verify eligibility and remaining attempts in Drips. Submission is unconfirmed. |

## Recheck the evidence

From the root of a clean checkout, run

```sh
node scripts/check-docs.mjs
node liquivault-contracts/scripts/verify-deployment.mjs
node scripts/check-appeal-gates.mjs --require-complete
node --test scripts/check-appeal-gates.test.mjs
```

The internal evidence check accepts the historical transfer. Passing it does not establish independent use of this app release. The deployment verifier checks the saved record offline. For a fresh network read, follow the [release instructions](RELEASE_CANDIDATE.md).

No independent security audit, production readiness or approval is claimed. Read the [known limitations](KNOWN_LIMITATIONS.md) and [historical assessments](archive/README.md).
