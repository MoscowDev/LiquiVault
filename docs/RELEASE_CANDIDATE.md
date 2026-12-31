# LiquiVault release status

## Protocol 30 candidate · 31 December 2026

The local candidate migrates all three contracts to Soroban SDK 30.1.0. It has 36 passing Rust tests, three CLI 30.1.0 WASM builds, passing SDK checks, 37 frontend tests and eight controlled-wallet browser tests. See [CHANGELOG.md](../CHANGELOG.md) and [Protocol 30 evidence](PROTOCOL_30.md) for commands and hashes.

This candidate has not been deployed to Testnet or published on GitHub. The hosted app and signed receipt refer to the previous deployment. Do not use that receipt to represent the Protocol 30 WASM.

## Previous Testnet deployment · 25 December 2026

| Release detail | Reference |
| --- | --- |
| Repository | [Historical source revision cc685c3](https://github.com/MoscowDev/LiquiVault/tree/cc685c3357ddbab2ec01b62ca6b9961941c7c52a) |
| Deployment | [unified-20261225](../liquivault-contracts/deployments/testnet.json), 20 signed transactions |
| Frontend | [Existing Testnet app](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) |
| Asset | LVTEST. See the manifest for issuer and contract IDs. |

Run node liquivault-contracts/scripts/verify-deployment.mjs for an offline receipt check. The SDK example can perform live reads against those historical contract IDs. For candidate build and deployment instructions see [deployment reproduction](deployment.md). Preserve the old receipt as historical evidence.
