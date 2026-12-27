import Link from "next/link";
import { STELLAR_CONFIG } from "@/lib/sdk";
export default function SetupPage() {
  const receipt = JSON.parse(
    process.env.NEXT_PUBLIC_RECEIPT_CONTRACTS || "null",
  );
  const { contracts, network, networkPassphrase } = STELLAR_CONFIG;
  const matches =
    receipt &&
    network.toUpperCase() === "TESTNET" &&
    networkPassphrase === "Test SDF Network ; September 2015" &&
    receipt.invoiceRegistry === contracts.invoiceAsset &&
    receipt.liquidityPool === contracts.liquidityPool &&
    receipt.factoringEscrow === contracts.escrowRouting &&
    receipt.usdcToken === contracts.usdcToken;
  return (
    <article className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">Try LiquiVault on testnet</h1>
      <dl className="rounded-lg border border-slate-700 p-4 space-y-1 break-all">
        <dt className="text-slate-400">Frontend revision</dt>
        <dd className="font-mono text-sm">
          {process.env.NEXT_PUBLIC_BUILD_REVISION || "Unavailable"}
        </dd>
        <dt className="text-slate-400">Deployment ID</dt>
        <dd className="font-mono text-sm">
          {matches
            ? process.env.NEXT_PUBLIC_RECEIPT_ID || "Unavailable"
            : receipt
              ? "Configuration differs from Testnet receipt"
              : "Unavailable"}
        </dd>
      </dl>
      <p>
        This prototype explores advances against invoice commitments on Stellar.
        A configured verifier approves invoices; a pool finances advances and
        accounts for repayment or loss. Commercial verification, legal
        assignment and collection remain off-chain responsibilities.
      </p>
      <p className="text-amber-300">
        Testnet only, pre-audit. LVTEST is a custom demonstration token, not
        Circle USDC. It has no promised monetary value. Both tranches can lose
        their entire deposit.
      </p>
      <ol className="list-decimal pl-6 space-y-4">
        <li>
          Install Freighter from its official website, create a dedicated test
          wallet and select Testnet. Never share a recovery phrase or secret
          key.
        </li>
        <li>
          Fund the wallet with test XLM using{" "}
          <a className="underline" href="https://lab.stellar.org/account/fund">
            Stellar Lab funding
          </a>
          . XLM pays network fees; it is separate from LVTEST.
        </li>
        <li id="trustline">
          <strong>Missing LVTEST trustline?</strong> In Freighter on Testnet,
          open the account you will use, choose to add a custom asset and enter
          LVTEST. Confirm the issuer with the deployment operator.
          {STELLAR_CONFIG.network.toUpperCase() === "TESTNET" &&
            STELLAR_CONFIG.contracts.usdcToken ===
              "CDN2U4UCDFKIGLUAEN6NX2WNVFOTVC6TVWVLAATNTGVS3BMQ2VMCJGO4" && (
              <span className="block">
                Expected Testnet issuer{" "}
                <code className="break-all">
                  GAVCH2DEZLPDA73A4TCBA4OLP3CAXVGAVRASYFSHGWCAQTCON6CNVXCX
                </code>
              </span>
            )}
          Review the changeTrust operation and issuer before signing. Keep
          enough XLM for the account reserve and fees. Refresh the wallet and
          check that LVTEST appears. A zero balance means you still need tokens.
          Obtain LVTEST from the deployment operator before attempting deposits
          or repayment. There is currently no public LVTEST faucet. Share only
          your public address. Alternatively, deploy your own isolated instance
          using the contract deployment guide.
        </li>
        <li>
          <Link className="underline" href="/investor">
            Provide liquidity
          </Link>{" "}
          as senior or junior capital. Read the first-loss risk and the 24-hour
          position lock; each top-up resets the lock for that tranche.
        </li>
        <li>
          <Link className="underline" href="/merchant">
            Mint an invoice
          </Link>{" "}
          with a future maturity, debtor public address and document hash. Use
          synthetic documents only. Connect the named debtor wallet and open the{" "}
          <Link href="/debtor" className="underline">
            debtor inbox
          </Link>{" "}
          to accept or reject. After acceptance, a separate{" "}
          <Link href="/verifier" className="underline">
            verifier
          </Link>{" "}
          must approve before factoring.
        </li>
        <li>
          After verifier approval, factor the invoice and inspect the confirmed
          transaction hash. The merchant receives a discounted advance. To
          repay, connect the debtor wallet, open the debtor inbox and select{" "}
          <strong>Repay in full</strong>. The payer needs the entire face amount
          in LVTEST. Check the payment history after confirmation.
        </li>
        <li>
          After the lock expires, check withdrawal eligibility. Idle liquidity,
          pool pause and junior coverage can still prevent redemption.
        </li>
      </ol>
      <h2 className="text-xl font-semibold">Configured contracts</h2>
      <dl className="space-y-3 break-all text-sm font-mono">
        {Object.entries(STELLAR_CONFIG.contracts).map(([name, address]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{address}</dd>
          </div>
        ))}
      </dl>
      <p>
        If repayment is interrupted, reopen the invoice in the same browser
        profile and check the saved transaction hash. Keep site data intact.
        An unavailable result can still confirm. For other wallet actions,
        save the hash and verify it before retrying.
      </p>
      <p>
        <a
          className="underline"
          href="https://github.com/MoscowDev/LiquiVault/blob/main/docs/wallet-demo.md"
        >
          Wallet walkthrough and evidence checklist
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          href="https://github.com/MoscowDev/LiquiVault/tree/main/liquivault-contracts"
        >
          Deploy an isolated test instance
        </a>
      </p>
    </article>
  );
}
