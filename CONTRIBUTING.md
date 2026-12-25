# Contributing

Choose the directory for your change: [contracts](liquivault-contracts/README.md), [SDK](liquivault-sdk/README.md), [frontend](liquivault-frontend/README.md), or the root documentation. Submit changes together in one pull request.

## Setup

Use Node.js 22.13+ and npm for the frontend and SDK. Build the SDK before installing the frontend:

```sh
git clone https://github.com/MoscowDev/LiquiVault.git
cd LiquiVault
npm ci --prefix liquivault-sdk
cd liquivault-frontend
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

To run the app locally, follow the [environment and startup steps](README.md#run-locally). For SDK changes, run `npm run typecheck`, `npm test` and `npm run build` in `liquivault-sdk`. Run `npm ci` in `liquivault-frontend` to refresh its packaged SDK.

For contracts, use Rust with the `wasm32v1-none` target and follow the [contract build and test commands](liquivault-contracts/README.md). Use the documented cdylib build to produce deployable WASM and Stellar CLI for deployment or signed network demonstrations.

## Working on an issue

Read the issue and affected code before requesting assignment. Describe a bounded approach and disclose dependencies. Do not request work that is already complete or fabricate activity. Follow the [Code of Conduct](CODE_OF_CONDUCT.md).

Create a branch, keep the change focused, and include:

- The problem and resulting behavior.
- Meaningful verification, including failures or checks you could not run.
- Documentation changes for changed APIs, arithmetic or operational assumptions.
- A reference to the issue being resolved.

Never commit secret keys, wallet seeds, auth tokens, `.env.local`, or local Stellar configuration. Public contract IDs, public keys and transaction hashes are appropriate deployment evidence.

## Review

Maintainers review correctness, security, test quality and contributor clarity. Passing CI is necessary but does not establish security. Contract changes should cover authorization, arithmetic boundaries and cross-contract consistency. If AI tools helped, understand and verify the resulting work; do not submit untested generated changes.

Security-sensitive findings belong in private reports under the [security policy](docs/SECURITY.md), not public issue bodies. For non-sensitive work, use the repository's issue template with clear acceptance criteria.

## Documentation checks

```sh
node scripts/check-docs.mjs
```

This checks relative Markdown links and text integrity in this repository. CI also checks external links. Keep historical evidence explicitly dated and separate from current source verification. Do not describe testnet tokens as Circle USDC or on-chain records as legally enforceable assignments.

## Drips Wave

Use the [roadmap](docs/ROADMAP.md) and [open issues](https://github.com/MoscowDev/LiquiVault/issues) to find work in this repository. Participation follows the [official maintainer process](https://docs.drips.network/wave/maintainers/participating-in-a-wave/). A local label does not establish acceptance or reward eligibility. Maintainers should publish scoped issues, check applications during a Wave, and review submissions promptly. No response-time or approval guarantee is made here.
