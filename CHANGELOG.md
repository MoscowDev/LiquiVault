# Changelog

## v0.1.0-testnet.1 (published 31 December 2026)

The release version tracks the 0.1.0 contracts and frontend. The separately packaged SDK retains version 1.0.0.

- Migrated all three contracts from Soroban SDK 21.7.7 to 30.1.0. Updated contract registration, token transfers, upgrade calls and typed events. Preserved public entry points and financial formulas.
- Added regressions for rejected advances and unsigned withdrawals. The Rust suite grew from 34 to 36 passing tests. Some tests mock authorization.
- Verified JavaScript argument encoding against the CLI-built specifications. Added a Testnet and audit warning and Vercel commit metadata support.
- Updated the deployment runner to require Protocol 30 on Testnet and reconcile RPC and Horizon receipts.

### Local artifacts

Rust 1.99.1, Stellar CLI 30.1.0, wasm32v1-none, locked release build. See [build commands](liquivault-contracts/README.md).

| WASM | Bytes | SHA-256 |
| --- | ---: | --- |
| invoice_registry | 18907 | 34ea76fa896e83ff9b19345c0ca962150d305557c1296500a9e0eabc1b7de775 |
| liquidity_pool | 21697 | 98a439f9171562e95cd8a8ef9d726adcf82dab7310b73627c8f27445219897e6 |
| factoring_escrow | 19186 | d5bc48efcd766000bbeeef54d96831809e3790180b43dccb3baf4fe9791fca3f |

### Release gates

The current [Testnet receipt](liquivault-contracts/deployments/testnet.json) records the Protocol 30 deployment and verified lifecycle under run `p30-20261231-final`. The December 25 record is preserved separately. The existing public frontend was updated and its setup page checked against the new manifest. The [v0.1.0-testnet.1 release](https://github.com/MoscowDev/LiquiVault/releases/tag/v0.1.0-testnet.1) is published on GitHub. No professional audit, legal validation of invoices, repayment guarantee or Mainnet support is claimed.
