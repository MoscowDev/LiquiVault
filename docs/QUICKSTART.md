# Five minutes with LiquiVault

Follow one 10,000 LVTEST invoice from issue to settlement using the public app and its signed Testnet receipt. You need a browser and an internet connection. Leave your wallet disconnected throughout this tour.

## Minute 1 · Find the right asset

Open [Testnet setup](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site/setup). Compare the LVTEST issuer with `testUsdcAsset` in the [deployment record](../liquivault-contracts/deployments/testnet.json). Stellar identifies an asset by code **and issuer**. Two tokens called LVTEST can be different assets.

![Testnet setup showing wallet funding and issuer instructions](images/setup.png)

## Minute 2 · Read the pool

Open [Analytics](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site/dashboard). Wait for the contract snapshot. Compare total liquidity with the amount available. The [December snapshot](images/dashboard.png) shows 70,192.9419806 LVTEST available after repayment and 0% utilization. Today's totals may differ. The activity list belongs to your browser session.

## Minute 3 · Inspect the invoice form

Open [Merchant](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site/merchant). Locate the debtor address, face value, payment terms and document digest. The digest binds the invoice to a file. A separate verifier still needs to check the underlying claim. Leave the form unsubmitted.

![Merchant invoice form with the document hash and debtor fields](images/merchant.png)

## Minute 4 · Trace invoice 1

Open the [signed record](../liquivault-contracts/deployments/testnet.json) and search for `acknowledge-invoice`. Follow the next three entries.

| Ledger | What happened |
| --- | --- |
| 6434498 | The debtor accepted the invoice. |
| 6434500 | A separate verifier approved it. |
| 6434502 | The merchant received 9,785.6200216 LVTEST. |
| 6434504 | The debtor repaid the full 10,000 LVTEST. |

The [settlement transaction](https://stellar.expert/explorer/testnet/tx/9fff0f3b0678fee51e8e6be98f696868ad50fda9f57e0ac8d9a06cad08dac8cd) used the same invoice ID. If the explorer no longer retains that history, use the saved receipt.

## Minute 5 · Reconcile the payment

Open [Liquidity](https://liquivault-testnet-moscowdev.dependablehamster1.chatgpt.site/investor). Compare the pool totals with the personal position cards, which need a connected wallet. The difference between face value and advance was 214.3799784 LVTEST. Of that, 192.9419806 went to liquidity providers and 21.4379978 to the treasury. The advance was fully repaid.

![Liquidity view showing tranche controls and the pool snapshot](images/investor.png)

## Next steps

- If the snapshot is unavailable, check the RPC status message, wait for a refresh and consult the [saved evidence](EVIDENCE.md). An unavailable balance is not a confirmed zero.
- To sign transactions, use a dedicated Testnet wallet and the [wallet walkthrough](wallet-demo.md). Test XLM pays fees. The operator supplies LVTEST and coordinates verification.
- To run locally, follow the [installation instructions](../README.md#run-locally). To report a confusing step, [share feedback](https://github.com/MoscowDev/LiquiVault/issues/new?template=testnet-feedback.md). Omit keys and private invoice details.
