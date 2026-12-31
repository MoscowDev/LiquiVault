# Deployment and smoke-test reproduction

## Current state

The current Protocol 30 deployment uses Soroban SDK 30.1.0 and Stellar CLI 30.1.0. Its public manifest is `liquivault-contracts/deployments/testnet.json`; the December 25 receipt is preserved separately. The existing public Site is updated with the current IDs. Hashes and lifecycle evidence are in [CHANGELOG.md](../CHANGELOG.md) and [PROTOCOL_30.md](PROTOCOL_30.md).

## Prerequisites and local checks

Use Rust 1.99.1, Stellar CLI 30.1.0, Node.js 22.20.0 and the wasm32v1-none target. SDK 30 contract specifications are built with Stellar CLI.

```sh
rustup target add wasm32v1-none
cargo test --workspace --locked
cargo fmt --all -- --check
cargo clippy --all-targets --locked -- -A clippy::inconsistent_digit_grouping -A clippy::too_many_arguments -D warnings
for c in invoice_registry liquidity_pool factoring_escrow; do
  stellar contract build --locked --package "$c"
done
node liquivault-sdk/scripts/check-wasm.mjs
```

Run SDK and frontend checks as described in their component READMEs.

## Reproducing a signed Testnet demonstration

A fresh signed run creates isolated CLI identities and changes public Testnet state. Use a unique run ID.

```sh
node liquivault-contracts/scripts/deploy-testnet.mjs p30-YYYYMMDD-01
```

The runner checks the Testnet passphrase and Protocol 30, funds demo accounts, deploys and initializes the contracts in dependency order, deposits senior and junior liquidity, creates and verifies an invoice, factors it and settles it. It stores resumable progress in the ignored .stellar directory. After completion run:

```sh
node liquivault-contracts/scripts/verify-deployment.mjs
node scripts/check-release.mjs --wasm
node scripts/sync-deployment.mjs
```

Syncing updates SDK fixtures and frontend defaults. Review those changes and rebuild clients. Preserve existing `.env.local` overrides. The current public app uses the current manifest. For a future deployment, verify the replacement against its new manifest before changing any public URL.

## Evidence limits

Do not treat the December receipt as evidence for upgraded contracts. Publish a new manifest only after all on-chain assertions pass. Record contract IDs, transaction hashes, ledgers, source revision, CLI and Rust versions, and WASM hashes. The demo uses test assets and operator-controlled accounts. It does not prove legal invoice title, enforceable repayment, independent adoption or audited safety.
