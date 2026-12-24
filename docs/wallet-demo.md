# Wallet demonstration on testnet

This walkthrough uses the current issuer-controlled **LVTEST** asset and repaired testnet deployment. It is not Circle-issued USDC. Use a development wallet; no real funds are required. The signed CLI proof and an interactive Freighter demonstration are different verification scopes.

## Prepare

1. Install/unlock the Varial wallet extension (formerly Freighter; the app still connects through the Freighter API) and select Stellar testnet with passphrase `Test SDF Network ; September 2015`.
2. Fund its public account through Stellar Friendbot. XLM pays network fees; Friendbot does not supply LVTEST.
3. Add a trustline for the `testUsdcAsset` code and issuer in the [deployment record](https://github.com/MoscowDev/liquivault-contracts/blob/main/deployments/testnet.json). Approve the trustline in the wallet. Alternatively, run `node scripts/prepare-wallet-trustline.mjs <public key>` from this repository (with the sibling `liquivault-sdk` checkout installed) to print an unsigned changeTrust XDR, then sign and submit it with your wallet; the script never signs or submits. Never paste the wallet seed into an issue, application, browser form or repository.
4. Obtain test tokens from the deployment's test issuer. If you created your own deployment, its isolated admin alias is available in the ignored CLI config directory. A public record does not grant access to its issuer key.

From a contracts checkout whose own deployment runner created the keys:

```sh
stellar --config-dir .stellar/proofs/<run-id>/config contract invoke \
  --id <usdcToken> --source admin --network testnet -- \
  mint --to <WALLET_PUBLIC_KEY> --amount 100000000000
```

That mints 10,000 test tokens using seven decimals. Replace public IDs with your own record. Do not expose the local config folder or share generated keys.

## Try the application

The [hosted testnet demo](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site) includes `/setup` instructions and a `/verifier` screen. After inspecting an invoice by ID, connect the configured verifier/admin wallet to approve it; the registry checks that role on-chain. Funding and verifier access are operator-assisted. The hosted demo does not expose an issuer/verifier private key or provide a public token faucet.

Follow the [frontend setup](https://github.com/MoscowDev/liquivault-frontend#readme), copy its environment example and start the server. Connect Freighter. A missing wallet, rejected access or wrong network should show an error and leave the wallet disconnected.

For a small demonstration, change the form's sample amount to 1,000 test tokens, deposit into either tranche and approve the prepared transaction. Wait for a confirmed ledger and refreshed balance. The full position in that tranche is now locked for 24 hours; topping up resets that lock. Do not treat an arithmetic withdrawal preview as authorization.

Mint a 1,000-test-token invoice with a distinct debtor account, future maturity and reference. Select a synthetic invoice file to compute its SHA-256 digest locally or paste the 64-character hexadecimal digest. Replace any larger sample amount in the form. The result must be **Issued**. The verifier/admin must inspect the underlying test data and approve separately after debtor acceptance.

**Duplicate registration.** On a fresh deployment of the updated registry, repeat the mint with the same merchant and file. Even with a different reference, expect `DuplicateDocument` (registry error 12) and no second invoice. If the first attempt timed out, check its transaction hash on Testnet and locate the original invoice before retrying.

The registry checks the exact digest per merchant. Another merchant can submit the same digest, and re-exporting a file can change its digest even when the invoice looks identical. Earlier records have no automatic backfill. Verifiers still need to check whether the underlying receivable has already been submitted or financed.

On a fresh deployment of the updated contracts, reconnect with the named debtor wallet and visit /debtor. Check the document digest, amount, currency, merchant and maturity before accepting. Verify that the status becomes **Acknowledged**. Use a second synthetic document to test rejection. A rejected invoice must remain ineligible for verification and financing. Older hosted builds and receipts predate these checks.

For a deployment you control, the equivalent acceptance command is

```sh
stellar contract invoke --id <invoiceRegistry> --source debtor --network testnet -- respond_invoice --debtor <DEBTOR_PUBLIC_KEY> --invoice_id <ID> --accept
```

Then verify with a separate verifier alias.

```sh
stellar --config-dir .stellar/proofs/<run-id>/config contract invoke \
  --id <invoiceRegistry> --source verifier --network testnet -- \
  verify_invoice --caller <VERIFIER_PUBLIC_KEY> --invoice_id <ID> --risk_tier 1
```

Wait for the next snapshot, preview the contract quote and factor the verified invoice. The pool needs enough idle liquidity.

### Check pool utilization

Open the dashboard and compare **Pool Utilization Ratio** with **Current Utilization** on the investor page after refreshing both. Both divide deployed capital by combined senior and junior assets and display the percentage rounded to one decimal place. An empty pool displays 0%.

For example, with 8,000 LVTEST in senior assets and 2,000 in junior assets, 3,000 deployed means 30% utilization and 7,000 idle. Financing another invoice with a 900 LVTEST advance raises utilization to 39% if total assets stay unchanged. Use the advance for this calculation, even if the invoice face value is 1,000 LVTEST.

After repayment, check deployed capital again. The advance leaves deployed capital and retained yield can change total assets. Recalculate the percentage using the refreshed balances. Utilization alone does not tell you how much a particular provider can withdraw.

### Repay a financed invoice

1. Connect the named debtor wallet, open `/debtor` and refresh. Match the invoice ID, merchant, token and face amount to the invoice. The payment history should show when financing occurred.
2. For a 1,000 LVTEST invoice, the payer needs 1,000 LVTEST plus XLM for fees. The merchant's discounted advance does not reduce the repayment amount. Choose **Repay in full** and inspect the transaction before signing. The contract also allows a different payer, including the merchant.
3. After confirmation, refresh and check for **Settled**, the payment time and the absence of another repayment action. The pool's deployed capital should fall by the advance. A disputed invoice has no funded escrow to repay. A defaulted invoice is closed.

The inbox reads the current escrow record. To identify the payer, inspect the escrow's `settled` event in the confirmed transaction. A missing or inconsistent escrow record disables payment in the inbox.

## Check failure behavior

Record the session using the [session worksheet](SESSION_WORKSHEET.md). Keep it marked incomplete until the official extension actually signs and the network confirms the lifecycle. Record the public wallet address, date, browser/Freighter versions, frontend commit or hosted build provenance, invoice ID, and each transaction hash. Capture separate verifier approval, before/after balances and Issued/Acknowledged/Verified/Factored/Settled transitions. Rejection must leave balances unchanged and produce no submitted success transaction. Record actual account/network-switch behavior too. A redemption attempt during the 24-hour lock should explain why it is unavailable; do not claim a completed redemption without waiting and confirming it.

Reject a wallet signature: no success hash or artificial balance change should appear. Switch the wallet account/network: reconnect before continuing. If submission or confirmation is interrupted, inspect the reported hash on testnet before retrying. A transaction may confirm after a client timeout.

The UI lists the connected merchant's invoices and confirmed activity from this session, not a global history. APY/default-rate history and KYB/SEP-10/SEP-24 flows are unavailable. A checklist run is not an independent audit or production certification.

## Test a pre-financing dispute on a fresh deployment

1. Accept an invoice. From the debtor inbox, choose a public reason and sign **Open dispute**. Keep supporting evidence off-chain.
2. Confirm the merchant cannot factor and the verifier cannot approve while the status is Disputed. Inspect the same ID in /verifier using a verifier or admin distinct from the debtor, merchant and current owner.
3. Choose **Return for debtor review**. Confirm the status is Issued and both approvals are required again.
4. Accept and verify again. Open a second dispute before financing. Check that its round increased, then choose **Cancel invoice permanently**. Confirm the status remains Cancelled and financing is unavailable.
