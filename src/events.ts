import { rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ContractAddresses, InvoiceStatus, RiskTier } from "./types";

export const invoiceStatuses = [
  InvoiceStatus.Issued,
  InvoiceStatus.Verified,
  InvoiceStatus.Factored,
  InvoiceStatus.Settled,
  InvoiceStatus.Defaulted,
  InvoiceStatus.Acknowledged,
  InvoiceStatus.Rejected,
  InvoiceStatus.Disputed,
  InvoiceStatus.Cancelled,
] as const;

type EventInput = Pick<
  rpc.Api.EventResponse,
  "type" | "contractId" | "topic" | "value" | "inSuccessfulContractCall"
>;

function scalar<T>(v: xdr.ScVal, type: string): T {
  if (v.type !== type) throw new TypeError("Invalid event field");
  return scValToNative(v) as T;
}
function tuple(v: xdr.ScVal, size: number) {
  if (v.type !== "scvVec") throw new TypeError("Expected event tuple");
  const fields = v.value;
  if (!fields || fields.length !== size)
    throw new TypeError("Invalid event tuple");
  return fields;
}
const amount = (v: xdr.ScVal) => scalar<bigint>(v, "scvI128");
const address = (v: xdr.ScVal) => scalar<string>(v, "scvAddress");
const code = (v: xdr.ScVal) => scalar<number>(v, "scvU32");

/** Ignore unrelated, failed, malformed or unknown RPC events. */
export function decodeLiquiVaultEvent(
  event: EventInput,
  contracts: ContractAddresses,
) {
  if (
    event.type !== "contract" ||
    event.inSuccessfulContractCall === false ||
    !event.contractId
  )
    return null;
  try {
    const source = event.contractId.contractId();
    const { topic, value } = event;
    const name = scalar<string>(topic[0], "scvSymbol");
    if (source === contracts.invoiceRegistry && topic.length === 2) {
      const invoiceId = scalar<bigint>(topic[1], "scvU64");
      const [a, b] = tuple(value, 2);
      if (name === "status") {
        const previous = invoiceStatuses[code(a)],
          status = invoiceStatuses[code(b)];
        return previous && status
          ? ({ name, invoiceId, previous, status } as const)
          : null;
      }
      if (name === "verified") {
        const riskTier = [RiskTier.TierA, RiskTier.TierB, RiskTier.TierC][
          code(b)
        ];
        return riskTier
          ? ({ name, invoiceId, verifier: address(a), riskTier } as const)
          : null;
      }
    }
    if (source === contracts.factoringEscrow) {
      const invoiceId = scalar<bigint>(topic[1], "scvU64");
      if (name === "default" && topic.length === 2)
        return { name, invoiceId, principal: amount(value) } as const;
      if (topic.length !== 3) return null;
      const actor = address(topic[2]);
      const [faceValue, x, y] = tuple(value, 3).map(amount);
      if (name === "settled")
        return {
          name,
          invoiceId,
          payer: actor,
          faceValue,
          lpYield: x,
          protocolCut: y,
        } as const;
      if (name === "factored")
        return {
          name,
          invoiceId,
          merchant: actor,
          faceValue,
          netPayout: x,
          totalDiscount: y,
        } as const;
    }
    if (source === contracts.liquidityPool) {
      if (name === "loss" && topic.length === 1) {
        const [juniorLoss, seniorLoss] = tuple(value, 2).map(amount);
        return { name, juniorLoss, seniorLoss } as const;
      }
      if (topic.length !== 2) return null;
      const actor = address(topic[1]);
      if (name === "repaid") {
        const [principal, lpYield, protocolCut] = tuple(value, 3).map(amount);
        return {
          name,
          escrow: actor,
          principal,
          lpYield,
          protocolCut,
        } as const;
      }
      const [a, b] = tuple(value, 2);
      if (name === "allocate")
        return {
          name,
          escrow: actor,
          recipient: address(a),
          principal: amount(b),
        } as const;
      if (name === "deposit" || name === "j_deposit")
        return {
          name,
          provider: actor,
          amount: amount(a),
          sharesMinted: amount(b),
        } as const;
      if (name === "withdraw" || name === "j_withdrw")
        return {
          name,
          provider: actor,
          sharesBurned: amount(a),
          amount: amount(b),
        } as const;
    }
  } catch {
    return null;
  }
  return null;
}

export type LiquiVaultEvent = NonNullable<
  ReturnType<typeof decodeLiquiVaultEvent>
>;
