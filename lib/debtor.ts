import { nativeToScVal } from "@stellar/stellar-sdk";
import type { LiquiVaultSDK, InvoiceRecord } from "@liquivault/sdk";
import { STELLAR_CONFIG, type InvoiceStatus } from "./sdk";

export type ReviewInvoice = Omit<InvoiceRecord, "status"> & {
  status: InvoiceStatus;
};
const registry = STELLAR_CONFIG.contracts.invoiceAsset;
const idArg = (id: bigint) => nativeToScVal(id, { type: "u64" });

// The published SDK pin decodes statuses 5 through 8 as undefined.
export async function readInvoice(
  sdk: LiquiVaultSDK,
  id: bigint,
): Promise<ReviewInvoice> {
  const invoice = await sdk.invoiceRegistry.getInvoice(id);
  if (invoice.status) return invoice;
  const code = await sdk.rpc.simulateViewCall<number>(
    registry,
    "get_status_code",
    [idArg(id)],
  );
  const status = (
    ["Acknowledged", "Rejected", "Disputed", "Cancelled"] as const
  )[code - 5];
  if (!status) throw new Error("Unknown invoice state. Refresh to retry.");
  return { ...invoice, status };
}

export async function debtorPage(
  sdk: LiquiVaultSDK,
  debtor: string,
  offset: number,
) {
  const ids = await sdk.rpc.simulateViewCall<bigint[]>(
    registry,
    "get_debtor_invoices",
    [debtor, offset],
  );
  const rows = await Promise.all(ids.map((id) => readInvoice(sdk, id)));
  if (rows.some((row) => row.debtor !== debtor))
    throw new Error("Invoice debtor does not match the connected wallet.");
  return rows;
}

export async function submitDecision(
  sdk: LiquiVaultSDK,
  debtor: string,
  id: bigint,
  accept: boolean,
  sign: (xdr: string) => Promise<string>,
) {
  const account = await sdk.rpc.server.getAccount(debtor);
  const tx = sdk.builder.buildTransaction(
    account,
    registry,
    "respond_invoice",
    [debtor, idArg(id), accept],
  );
  return sdk.rpc.executeContractCall<void>(tx.toXDR(), sign);
}

export const reasons = [
  "Amount or currency",
  "Payment terms",
  "Document mismatch",
  "Other",
] as const;
export type DisputeAction =
  { reason: number } | { round: number; cancel: boolean };
export async function readDispute(sdk: LiquiVaultSDK, id: bigint) {
  const [round, reason] = await sdk.rpc.simulateViewCall<[number, number]>(
    registry,
    "get_dispute",
    [idArg(id)],
  );
  if (!Number.isInteger(round) || round < 1 || !reasons[reason - 1])
    throw new Error("Unknown dispute details");
  return { round, reason };
}
export async function submitDispute(
  sdk: LiquiVaultSDK,
  actor: string,
  id: bigint,
  action: DisputeAction,
  sign: (xdr: string) => Promise<string>,
) {
  const source = await sdk.rpc.server.getAccount(actor);
  const tx =
    "reason" in action
      ? sdk.builder.buildTransaction(source, registry, "open_dispute", [
          actor,
          idArg(id),
          action.reason,
        ])
      : sdk.builder.buildTransaction(source, registry, "resolve_dispute", [
          actor,
          idArg(id),
          action.round,
          action.cancel,
        ]);
  return sdk.rpc.executeContractCall<void>(tx.toXDR(), sign);
}
