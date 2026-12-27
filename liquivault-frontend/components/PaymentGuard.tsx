"use client";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { pending, paymentKey, clearPayment } from "@/lib/repayment";
import { createSDK } from "@/lib/sdk";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("payment-change", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("payment-change", update);
  };
}

export function PaymentGuard({
  id,
  children,
}: {
  id: string | bigint;
  children: ReactNode;
}) {
  const key = paymentKey(id);
  const hash = useSyncExternalStore(
    subscribe,
    () => pending(key),
    () => undefined,
  );
  if (hash === null) return children;
  if (hash === undefined) return <span>Checking payment history…</span>;
  if (!/^[a-f0-9]{64}$/.test(hash))
    return (
      <span role="alert">
        Cannot read the saved payment. Check browser storage before paying.
      </span>
    );
  return <Recovery key={key + hash} storageKey={key} hash={hash} />;
}

function Recovery({ storageKey, hash }: { storageKey: string; hash: string }) {
  const [attempt, recheck] = useState(0);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("Checking payment…");
  useEffect(() => {
    let active = true;
    createSDK()
      .rpc.server.getTransaction(hash)
      .then((result) => {
        if (!active) return;
        if (result.status === "FAILED") {
          setFailed(true);
          setMessage("Payment failed. You can retry.");
        } else if (result.status === "SUCCESS") {
          setMessage(
            "Payment confirmed. Refresh the invoice to see its updated status.",
          );
        } else
          setMessage("Payment still unconfirmed. Check again before retrying.");
      })
      .catch(() => {
        if (active)
          setMessage("Payment status unavailable. Check again later.");
      });
    return () => {
      active = false;
    };
  }, [hash, attempt]);
  return (
    <div className="max-w-sm whitespace-normal text-sm space-y-2">
      <p role="status">{message}</p>
      <code className="block break-all">{hash}</code>
      {failed ? (
        <button
          type="button"
          className="underline"
          onClick={() => clearPayment(storageKey, hash)}
        >
          Enable retry
        </button>
      ) : (
        <button
          type="button"
          className="underline"
          onClick={() => recheck((n) => n + 1)}
        >
          Check payment status
        </button>
      )}
    </div>
  );
}
