"use client";
import { PaymentGuard } from "@/components/PaymentGuard";
import { useEffect, useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { createSDK, STELLAR_CONFIG } from "@/lib/sdk";
import { reasons, debtorPage, type ReviewInvoice } from "@/lib/debtor";
import { Button } from "@/components/ui/button";
import type { EscrowRecord } from "@liquivault/sdk";

const sdk = createSDK();
export default function DebtorPage() {
  const { publicKey } = useWallet();
  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-3xl font-bold">Debtor inbox</h1>
      <p className="text-slate-300">
        Check the merchant, amount, currency and document hash against your
        records. Rejection is final. You can dispute an accepted invoice before
        financing. Acceptance requires separate verification before financing.
      </p>
      {publicKey ? (
        <Inbox key={publicKey} debtor={publicKey} />
      ) : (
        <p>Connect the debtor wallet to review invoices.</p>
      )}
    </section>
  );
}
function Inbox({ debtor }: { debtor: string }) {
  const { respondInvoice, disputeInvoice, isSigning } = useWallet();
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<ReviewInvoice[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    debtorPage(sdk, debtor, offset)
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((e) => {
        if (active)
          setError(
            "Could not load invoices. Check that the registry supports debtor review. " +
              String(e),
          );
      });
    return () => {
      active = false;
    };
  }, [debtor, offset, refresh]);
  function load(next: number) {
    setRows(null);
    setError("");
    setOffset(next);
    setRefresh((v) => v + 1);
  }
  async function decide(id: bigint, accept: boolean) {
    try {
      await respondInvoice(id, accept);
      load(offset);
    } catch {
      /* Wallet context reports failures and uncertain outcomes. */
    }
  }
  return (
    <>
      <div className="flex gap-3">
        <Button disabled={isSigning} onClick={() => load(0)}>
          Refresh
        </Button>
        <Button
          disabled={isSigning || offset === 0}
          onClick={() => load(offset - 10)}
        >
          Newer
        </Button>
        <Button
          disabled={isSigning || rows?.length !== 10}
          onClick={() => load(offset + 10)}
        >
          Older
        </Button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : rows === null ? (
        <p>Loading invoices...</p>
      ) : rows.length === 0 ? (
        <p>No invoices on this page.</p>
      ) : (
        rows.map((row) => {
          const known = row.currency === STELLAR_CONFIG.contracts.usdcToken;
          const amount = row.faceValue;
          return (
            <article
              key={String(row.invoiceId)}
              className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-5 break-all"
            >
              <h2 className="text-lg font-semibold">
                #{String(row.invoiceId)} / {row.invoiceNumber} /{" "}
                {row.status === "Issued" ? "Pending" : row.status}
              </h2>
              <p>
                {known
                  ? String(amount / 10000000n) +
                    "." +
                    String(amount % 10000000n).padStart(7, "0") +
                    " test tokens"
                  : String(amount) + " base units"}{" "}
                Due {new Date(row.maturityTimestamp * 1000).toUTCString()}
              </p>
              <p>Merchant / {row.merchant}</p>
              <p>Token / {row.currency}</p>
              <p>Document SHA-256 / {row.metadataHash}</p>
              {known &&
                ["Factored", "Settled", "Defaulted"].includes(row.status) && (
                  <Repayment row={row} refresh={() => load(offset)} />
                )}
              {row.status === "Issued" && (
                <div className="flex flex-wrap items-center gap-3">
                  {known ? (
                    <Button
                      disabled={isSigning || row.maturityTimestamp <= now}
                      onClick={() => void decide(row.invoiceId, true)}
                    >
                      Accept invoice
                    </Button>
                  ) : (
                    <span>Unrecognized token. Acceptance unavailable.</span>
                  )}
                  <Button
                    variant="outline"
                    disabled={isSigning}
                    onClick={() => void decide(row.invoiceId, false)}
                  >
                    Reject invoice
                  </Button>
                </div>
              )}
              {(row.status === "Acknowledged" || row.status === "Verified") && (
                <form
                  className="space-y-2"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const reason = Number(
                      new FormData(event.currentTarget).get("reason"),
                    );
                    if (!reasons[reason - 1]) return;
                    try {
                      await disputeInvoice(row.invoiceId, { reason });
                      load(offset);
                    } catch {
                      /* Wallet reports errors. */
                    }
                  }}
                >
                  <p>
                    Opening a dispute blocks financing. The reason will be
                    public.
                  </p>
                  <select
                    name="reason"
                    aria-label={"Dispute reason for invoice " + row.invoiceId}
                    required
                    defaultValue=""
                    className="bg-slate-900 p-2"
                  >
                    <option value="" disabled>
                      Choose a reason
                    </option>
                    {reasons.map((reason, i) => (
                      <option key={reason} value={i + 1}>
                        {reason}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" variant="outline" disabled={isSigning}>
                    Open dispute
                  </Button>
                </form>
              )}
              {row.status === "Disputed" && (
                <p>
                  Financing is blocked. Share invoice #{String(row.invoiceId)}{" "}
                  with the verifier for review.
                </p>
              )}
            </article>
          );
        })
      )}
    </>
  );
}

function Repayment({
  row,
  refresh,
}: {
  row: ReviewInvoice;
  refresh: () => void;
}) {
  const { settleInvoice, isSigning } = useWallet();
  const [record, setRecord] = useState<EscrowRecord | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    sdk.factoringEscrow
      .getEscrowRecord(row.invoiceId)
      .then((entry) => {
        if (!active) return;
        const expected = row.status === "Factored" ? "Active" : row.status;
        if (
          entry.invoiceId !== row.invoiceId ||
          entry.merchant !== row.merchant ||
          entry.debtor !== row.debtor ||
          entry.faceValue !== row.faceValue ||
          entry.status !== expected
        ) {
          setFailed(true);
          return;
        }
        setRecord(entry);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [row]);
  if (failed)
    return (
      <p role="alert">
        Could not confirm the escrow details. Refresh before paying.
      </p>
    );
  if (!record) return <p>Checking escrow…</p>;
  return (
    <div className="space-y-2 border-t border-slate-700 pt-3">
      <h3 className="font-semibold">Payment history</h3>
      <p>Financed on {new Date(record.factoredAt * 1000).toUTCString()}</p>
      {record.status === "Settled" && (
        <p>Paid in full on {new Date(record.settledAt * 1000).toUTCString()}</p>
      )}
      {record.status === "Defaulted" && (
        <p>Default recorded. Repayment is closed.</p>
      )}
      {record.status === "Active" && (
        <>
          <p>
            Repayment transfers the full invoice amount shown above from your
            connected wallet.
          </p>
          <PaymentGuard id={row.invoiceId}>
            <Button
              disabled={isSigning}
              onClick={async () => {
                try {
                  await settleInvoice(row.invoiceId, row.faceValue);
                  refresh();
                } catch {
                  // The wallet reports rejected signatures and unknown outcomes.
                }
              }}
            >
              Repay in full
            </Button>
          </PaymentGuard>
        </>
      )}
    </div>
  );
}
