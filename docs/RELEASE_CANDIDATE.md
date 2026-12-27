# Upcoming Testnet candidate

This frontend and SDK update targets the existing signed deployment
`unified-20261225`. It introduces no new contract or asset. The public app
and receipt below describe the December release until a new build is published.

The setup page reports the Git revision and checks all four contract addresses
against the receipt. Both repayment views store the transaction hash locally
before broadcast. Reopen the invoice in the same browser profile to check it.
An unresolved lookup blocks another payment. A failed lookup due to network
loss is inconclusive. A ledger failure enables an explicit retry. Browser
storage does not transfer between devices or origins.

## Candidate verification

Use a clean checkout with Node 22 and Rust 1.99.1 including `wasm32v1-none`.
Follow the SDK, frontend and contracts workflows. After building all three
WASM files and the static export, run these checks from the repository root.

```sh
node liquivault-contracts/scripts/verify-deployment.mjs
node scripts/check-release.mjs --wasm
node scripts/check-release.mjs
npm run test:consumer --prefix liquivault-sdk
npm run test:browser --prefix liquivault-frontend
```

Before publishing, record the clean revision, browser results and receipt ID.
After publication compare the hosted setup page with the verified export.

## Testnet release · 25 December 2026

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
