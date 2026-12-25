# Testnet release · 25 December 2026

| Release detail | Reference |
| --- | --- |
| Repository | [MoscowDev/LiquiVault at cc685c3](https://github.com/MoscowDev/LiquiVault/tree/cc685c3357ddbab2ec01b62ca6b9961941c7c52a) |
| Deployment | [unified-20261225](../liquivault-contracts/deployments/testnet.json) with contract source revision `3f26cbc`, three WASM digests and 20 signed transactions |
| Frontend | [Public Testnet app](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) · Sites source `c9521c50b279b9f914026271b60be10a5b51df7c` |
| Asset | `LVTEST` issued by `GAVCH2DEZLPDA73A4TCBA4OLP3CAXVGAVRASYFSHGWCAQTCON6CNVXCX` |
| Checks | [Release CI and readiness](READINESS.md) · [Evidence](EVIDENCE.md) |

## Changes since November

- Debtors accept or reject before verification. A dispute blocks financing until resolution and fresh approval. The registry rejects repeated document digests from the same merchant.
- The debtor inbox displays escrow history and offers full repayment for active invoices.
- The frontend installs the SDK from this checkout. Both npm audits reported zero findings at release time. Future advisories can change that result.

## Verify without signing

From the repository root with Node.js 22.13+ and npm, run

```sh
node liquivault-contracts/scripts/verify-deployment.mjs
npm ci --prefix liquivault-sdk
npm run example --prefix liquivault-sdk -- --testnet
```

The first command checks the receipt offline. The last reads the pool, registry and escrow over Testnet RPC. Expect invoice `1`, status `Settled` and face value `100000000000` in base units. A Testnet reset, archived state or RPC outage can prevent live verification. Keep the original receipt intact.

## Upgrading from the November demo

Check the issuer even if your wallet already lists LVTEST. Earlier tokens belong to a different asset. Use the [wallet guide](wallet-demo.md) to add the new trustline and request funding. Existing invoice IDs and balances belong to their original contracts. The deployment did not migrate them.

The signed lifecycle used operator-controlled accounts. It did not test withdrawal after the 24-hour lock or demonstrate third-party use. See the [deployment runbook](deployment.md) for reproduction and [archive](archive/README.md) for older releases.
