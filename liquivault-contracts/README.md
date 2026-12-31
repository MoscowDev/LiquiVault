# LiquiVault contracts

[![CI](https://github.com/MoscowDev/LiquiVault/actions/workflows/contracts.yml/badge.svg)](https://github.com/MoscowDev/LiquiVault/actions/workflows/contracts.yml)
[MIT license](LICENSE)

Three experimental Soroban contracts for invoice factoring: `invoice_registry`, `liquidity_pool` and `factoring_escrow`. **Pre-audit, testnet only.** The demonstration uses a custom test token, not Circle-issued USDC.

## Build and test

The assurance suite runs with `cargo test -p factoring_escrow assurance --locked`. A fixed seed (`0x4c49515549564155`) generates 4,096 quote configurations across all three risk tiers, checking conservation, rounding and monotonicity. Additional tests cover expiry/configuration/overflow boundaries and registry/escrow wire round trips. Pool tests exercise 32 generated default allocations and verify first-loss order, total-asset conservation and token balances. Host authorization remains mocked where the test explicitly enables it; this is not an independent audit or network archival test.

Use Rust 1.99.1 and Stellar CLI 30.1.0. SDK 30 requires the CLI build step for the contract specification. Install the target:

```sh
rustup target add wasm32v1-none
cargo test --workspace --locked
cargo fmt --all -- --check
cargo clippy --all-targets --locked -- -A clippy::inconsistent_digit_grouping -A clippy::too_many_arguments -D warnings
for c in invoice_registry liquidity_pool factoring_escrow; do
  stellar contract build --locked --package "$c"
done
```

Crates are declared as rlibs for host tests. The explicit cdylib builds produce deployment WASM in `target/wasm32v1-none/release/`. The checked-in CI uses these same commands. See [CONTRIBUTING.md](CONTRIBUTING.md) for PowerShell instructions.

## Contracts and authorization

| Contract | Main entry points | Authority |
| --- | --- | --- |
| Registry | `mint_invoice`, `get_debtor_invoices`, `respond_invoice`, `verify_invoice`, `get_invoice`, `get_merchant_invoices`, `transfer_ownership` | Merchant issues, debtor accepts or rejects, separate verifier/admin verifies |
| Registry lifecycle | `mark_factored`, `mark_settled`, `mark_defaulted` | Configured escrow only |
| Pool | `deposit`, `withdraw`, `deposit_junior`, `withdraw_junior`, state/position getters | Provider authorizes token/share operations |
| Pool lifecycle | `allocate_liquidity`, `repay_liquidity`, `write_off_default` | Configured escrow; payer also authorizes repayment |
| Escrow | `preview_factoring_quote`, `factor_invoice`, `settle_invoice`, `mark_defaulted` | Owner factors; payer repays; admin defaults after grace |
| Administration | `set_paused`, `transfer_admin`, `upgrade`, contract-specific settings | Current admin; new admin also authorizes role transfer |

Exact argument names/order and types are in each `src/lib.rs` and `src/types.rs`. IDs/timestamps are `u64`; amounts/shares are `i128`; risk tiers encode as `u32`. On-chain ownership fields do not establish legal title to a receivable.

## Accounting protections

- Junior capital absorbs defaults before senior capital. Both tranches can lose their entire deposit.
- Junior yield is capped by its share of total capital and the configured bps (default 3,000; configured maximum 8,000). It is not a guaranteed yield premium.
- Each provider's latest deposit locks that tranche position for 24 hours, including previously held shares.
- Withdrawals require idle liquidity. Junior withdrawals must additionally preserve at least 10% coverage of deployed advances.
- A wiped-out tranche with outstanding shares rejects new deposits. No automatic recapitalization/reset exists.
- Registry defaults are escrow-only, preventing disconnected loss accounting.
- Escrow pause blocks new factoring while repayment and overdue default accounting remain available.
- All three contracts expose admin-authorized WASM upgrades. Storage compatibility and trusted admin custody remain necessary; no timelock or migration engine is included.

## Deployment evidence

For an isolated signed localhost lifecycle and the separately instrumented archival/recovery harness, see [local integration](docs-local-integration.md). The normal `--local` runner preserves public testnet evidence and uses generated local-network identities. The recovery fixture passed natural expiry, rejected signing, automatic restoration and withdrawal on a local network with documented timing overrides; it does not establish production timing or manual-fallback behavior.

[deployments/testnet.json](deployments/testnet.json) is the current public record. Historical records are explicitly dated. A deployment record is evidence only for its source/WASM identifiers; the October deployment does not contain the later repairs.

For a fresh signed demonstration use `node scripts/deploy-testnet.mjs` with Node.js 22.13+ and Stellar CLI 28.1+. The runner builds current WASM, uses isolated testnet identities, checkpoints progress, verifies the invoice lifecycle and accounting, and writes the public record only after all assertions pass. See the [shared deployment guide](https://github.com/MoscowDev/LiquiVault/blob/main/docs/deployment.md). Never commit local `.stellar/` configuration or secret keys.

## Documentation

- [Architecture and formulas](https://github.com/MoscowDev/LiquiVault/blob/main/docs/architecture.md)
- [Verification evidence](https://github.com/MoscowDev/LiquiVault/blob/main/docs/EVIDENCE.md)
- [Storage and archival limits](https://github.com/MoscowDev/LiquiVault/blob/main/docs/storage.md)
- [Security policy](SECURITY.md)
- [Contribution guide](CONTRIBUTING.md)

No mainnet readiness, independent audit, legal collection infrastructure or Drips approval is claimed.

### Document replay protection

On a fresh registry, a merchant can mint a given 32-byte document hash once, even if the invoice number changes. Registry error 12 means the document was already submitted. Check existing invoices before retrying. A different wallet or modified file can still represent the same debt. Verifiers must check the underlying obligation. Older records have no index entry. Use a fresh deployment or backfill historical commitments before relying on this check.

### Debtor review

Deploy the updated registry and escrow together on a fresh instance. Historical records lack debtor index entries and prior approvals do not establish consent. The [December Testnet record](deployments/testnet.json) includes debtor acceptance before verification.

Use get_debtor_invoices(debtor, offset) for ten IDs at a time, newest first. The named debtor signs respond_invoice(debtor, invoice_id, accept) once per review cycle. Acceptance before maturity sets Acknowledged (5). Rejection sets Rejected (6) permanently. A separate verifier or admin must approve before factoring. A wallet signature proves control of the address supplied by the merchant. Check the debtor's identity and the underlying obligation independently.

### Disputes before financing

The named debtor can call open_dispute(debtor, invoice_id, reason) on Acknowledged or Verified invoices. Public codes are 1 for amount or currency, 2 for terms, 3 for document mismatch and 4 for other. Keep evidence private. Disputed (7) blocks transfer, verification and factoring. The registry publishes dispute and resolved events with the invoice ID and round.

Read get_dispute(invoice_id) for the active (round, reason). A verifier or admin distinct from merchant, owner and debtor calls resolve_dispute(caller, invoice_id, round, cancel). True permanently cancels (8). False returns to Issued for new debtor consent and verification. Old rounds cannot resolve newer disputes. The first confirmed transition determines whether financing or a dispute takes effect. No funded invoice can be disputed through these methods.
