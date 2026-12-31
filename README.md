# LiquiVault

[![Docs](https://github.com/MoscowDev/LiquiVault/actions/workflows/ci.yml/badge.svg)](https://github.com/MoscowDev/LiquiVault/actions/workflows/ci.yml)

An experimental invoice-factoring application on Stellar Soroban. A merchant records an invoice commitment, the debtor accepts it, an independent verifier approves it, and a liquidity pool finances an advance. Repayment distributes yield; defaults consume junior capital before senior capital.

**Testnet only, pre-audit.** The demonstration token is issued for testing; it is not Circle-issued USDC. Neither tranche guarantees principal or returns. The contracts record on-chain ownership; they do not establish legal title, verify commercial documents, or enforce repayment off-chain.

[Five-minute tour](docs/QUICKSTART.md) · [Live Testnet app](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) · [Release notes](docs/RELEASE_CANDIDATE.md) · [Roadmap](docs/ROADMAP.md)

[![Analytics dashboard showing 70,192.9419806 LVTEST in the pool after settlement](docs/images/dashboard.png)](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site/dashboard)

*Historical screenshot captured 25 December 2026 with the wallet disconnected. Pool totals and contract IDs have since changed; use the live setup page for current deployment details.*

## Protocol 30 build

Businesses can collect cash before an invoice falls due. Liquidity providers earn a share of the discount and bear default risk. Stellar records asset transfers and account signatures. Soroban enforces invoice eligibility, pricing and tranche accounting. A document commitment cannot establish legal ownership or compel off-chain payment.

All three contracts use Soroban SDK 30.1.0. The [current Testnet manifest](liquivault-contracts/deployments/testnet.json) records the Protocol 30 contract addresses and verified invoice lifecycle. The [live frontend](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) is deployed from the current frontend source and displays the current manifest.

```mermaid
flowchart LR
  Merchant & Debtor & Verifier[Independent verifier] & LP[Liquidity provider] --> UI[Next.js and Freighter]
  UI --> SDK[TypeScript SDK]
  subgraph Stellar Testnet
    R[Invoice Registry]
    E[Factoring Escrow]
    P[Liquidity Pool]
    E -->|status and ownership| R
    E -->|advance, repayment or loss| P
    P --> SAC[LVTEST asset contract]
  end
  SDK --> R & E & P
```

## Start here

The current [Protocol 30 Testnet deployment](liquivault-contracts/deployments/testnet.json)
completed 20 signed transactions on 31 December 2026. Invoice 1 settled at
ledger 6542998 after debtor acceptance and separate verifier approval. The
December 25 deployment is preserved as
[historical evidence](liquivault-contracts/deployments/testnet-2026-12-25.json).
Check the issuer on **Testnet setup** before adding LVTEST. Balances from a
different issuer cannot fund this deployment.

**Try the app and [share feedback](https://github.com/MoscowDev/LiquiVault/issues/new?template=testnet-feedback.md).**
Start with Testnet setup. A failed connection or confusing instruction is
useful to report. Use synthetic data and omit wallet secrets. Permission to
quote your experience in the appeal is optional.

- **Try LiquiVault.** Open the [hosted Testnet demo](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) and follow the [wallet walkthrough](docs/wallet-demo.md) for LVTEST funding, deposits, and verifier approval.
- **Run the checks.** Follow the [contract checks](liquivault-contracts/README.md), [SDK checks](liquivault-sdk/README.md), or [frontend setup](liquivault-frontend/README.md). From the repository root, run `node scripts/check-docs.mjs`.
- **Verify the results.** Open the [evidence index](docs/EVIDENCE.md#current-evidence) for the current signed Testnet lifecycle and separately labeled historical wallet and tester records.

## Repository layout

| Directory | Purpose | License |
| --- | --- | --- |
| [Contracts](liquivault-contracts/README.md) | Invoice registry, senior/junior pool, factoring escrow | MIT |
| [SDK](liquivault-sdk/README.md) | Typed clients, Stellar transaction preparation, Freighter adapter | MIT |
| [Frontend](liquivault-frontend/README.md) | Merchant, liquidity-provider and snapshot views | MIT |
| Root | Shared design, evidence and contributor guidance | [Apache-2.0](LICENSE) |

Open issues and pull requests here for all three components. Each directory retains its own license, contribution guide and dependency lockfile. GitHub Actions runs the component checks from the repository root.

## How it works

![LiquiVault architecture with wallet signing, RPC calls and token operations](docs/images/architecture.svg)

[Explore contract responsibilities, pricing and failure paths](docs/architecture.md).

## Implemented behavior

1. A merchant mints an invoice in `Issued` status with debtor, token, amount, maturity and a SHA-256 document commitment.
2. The named debtor accepts or permanently rejects the invoice. Only an `Acknowledged` invoice can become `Verified` through a separate verifier or admin. The November receipts predate this requirement.
3. The merchant factors a verified, unexpired invoice. Escrow updates the registry and sends the pool-funded net advance atomically.
4. Any authorized payer can repay the face value. The pool recovers the advance and divides the discount into treasury and LP yield.
5. After maturity plus the configured grace period, the escrow admin can default an unpaid advance. Junior assets absorb losses first; senior assets absorb the remainder.

The same invoice record cannot be factored twice. Deduplicating separate records for the same real-world invoice remains the verifier's responsibility.

## Pool economics

Amounts are integers in token units; the demonstration uses seven decimal places. One token is `10_000_000` units. Divisions round down.

| Rule | Behavior |
| --- | --- |
| Junior yield cap | Lesser of configured bps and `floor(junior_assets * 10000 / total_tranche_assets)` |
| Senior yield | LP yield remaining after junior allocation |
| Defaults | Junior first, then senior |
| Withdrawal liquidity | Senior + junior assets - deployed capital |
| Withdrawal lock | Each deposit locks that provider's entire position in that tranche for 24 hours |
| Junior coverage | Withdrawal must leave at least 10% of deployed capital in junior assets |
| Wipeout | A tranche with zero assets and outstanding shares rejects fresh deposits |

A junior position does not guarantee a higher return per deposited token. The cap can reduce its configured allocation. Withdrawal delays limit immediate settlement round trips but do not eliminate all timing or default-exit incentives.

### Worked example

With a 100,000-token invoice, 73-day duration, 1,000 annual bps and 50 origination bps: time discount is 2,000, origination fee is 500, and the advance is 97,500. A 10% reserve sends 250 to treasury and leaves 2,250 LP yield. With 150,000 senior and 50,000 junior assets, junior's capital cap is 25%: junior earns 562.5 and senior earns 1,687.5. This is an illustrative configuration, not an investment projection.

## Run locally

Use Node.js 22.13+ for JavaScript tooling, Rust with `wasm32v1-none` for contracts, and Stellar CLI for deployment. Clone once and build the local SDK before installing the frontend. After SDK edits, rebuild it and rerun the frontend install with `npm ci` to refresh its packaged copy.

```sh
git clone https://github.com/MoscowDev/LiquiVault.git
cd LiquiVault
npm ci --prefix liquivault-sdk
cd liquivault-frontend
npm ci
cp .env.example .env.local
npm run dev
```

On PowerShell use `Copy-Item .env.example .env.local`. Open http://localhost:3000 and connect Freighter on the configured testnet. A funded wallet with the configured test token is needed for writes. The frontend starts disconnected and never fabricates a wallet or transaction result.

For contract commands, see the [contract README](liquivault-contracts/README.md). For current addresses and signed smoke-test evidence, use the [deployment record](liquivault-contracts/deployments/testnet.json); see the [deployment guide](docs/deployment.md) for provenance and reproduction.

## Documentation

- [Architecture and exact arithmetic](docs/architecture.md)
- [Verification evidence and its limits](docs/EVIDENCE.md)
- [Security model and disclosure](docs/SECURITY.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Storage and archival](docs/storage.md)
- [Deployment and smoke test](docs/deployment.md)
- [Manual wallet demonstration](docs/wallet-demo.md)

## Contributing

Start with the [roadmap and suggested tasks](docs/ROADMAP.md), check [open issues](https://github.com/MoscowDev/LiquiVault/issues) and follow the [contribution guide](CONTRIBUTING.md). Submit cross-component changes in a single pull request.

## Release and validation

- [Published Testnet release](https://github.com/MoscowDev/LiquiVault/releases/tag/v0.1.0-testnet.1), [current deployment evidence](docs/EVIDENCE.md#current-evidence) and [readiness checks](docs/READINESS.md)
- [Independent validation protocol](docs/VALIDATION_PLAN.md)
- [Historical reports and receipts](docs/archive/README.md)

SEP-10/KYB, SEP-24, historical APY/default-rate analytics and production underwriting infrastructure are not implemented. Test results establish the exercised behavior, not an independent security audit.
