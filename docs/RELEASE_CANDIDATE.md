# LiquiVault release status

## Protocol 30 Testnet release · 31 December 2026

The published release migrates all three contracts to Soroban SDK 30.1.0. Verification recorded 36 passing Rust tests, three CLI 30.1.0 WASM builds, 42 passing offline SDK tests, 37 frontend tests and eight controlled-wallet browser tests. See [CHANGELOG.md](../CHANGELOG.md) and [Protocol 30 evidence](PROTOCOL_30.md) for commands and hashes.

This release is deployed to Testnet and published as [v0.1.0-testnet.1](https://github.com/MoscowDev/LiquiVault/releases/tag/v0.1.0-testnet.1). Its current manifest records 20 verified transactions. The live Site has been updated to use the new manifest.

## Previous Testnet deployment · 25 December 2026

| Release detail | Reference |
| --- | --- |
| Repository | [Historical source revision cc685c3](https://github.com/MoscowDev/LiquiVault/tree/cc685c3357ddbab2ec01b62ca6b9961941c7c52a) |
| Current deployment | [p30-20261231-final](../liquivault-contracts/deployments/testnet.json), 20 signed transactions |
| Previous deployment | [unified-20261225](../liquivault-contracts/deployments/testnet-2026-12-25.json) |
| Frontend | [Live Protocol 30 Testnet app](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) |
| Asset | LVTEST. See the manifest for issuer and contract IDs. |

Run `node liquivault-contracts/scripts/verify-deployment.mjs` for an offline receipt check. The SDK example can perform live reads against the current contract IDs. For reproducible build and redeployment instructions see [deployment reproduction](deployment.md). The previous receipt remains available as historical evidence.
