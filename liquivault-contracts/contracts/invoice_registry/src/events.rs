use crate::types::{InvoiceStatus, RiskTier};
use soroban_sdk::{contractevent, Address, BytesN, Env};

#[contractevent(topics = ["init"], data_format = "vec")]
pub struct InitializedEvent {
    #[topic]
    admin: Address,
    verifier: Address,
    escrow: Address,
}

pub fn emit_initialized(env: &Env, admin: &Address, verifier: &Address, escrow: &Address) {
    InitializedEvent {
        admin: admin.clone(),
        verifier: verifier.clone(),
        escrow: escrow.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["minted"], data_format = "vec")]
pub struct InvoiceMintedEvent {
    #[topic]
    invoice_id: u64,
    #[topic]
    merchant: Address,
    debtor: Address,
    face_value: i128,
    maturity_timestamp: u64,
    metadata_hash: BytesN<32>,
}

pub fn emit_invoice_minted(
    env: &Env,
    invoice_id: u64,
    merchant: &Address,
    debtor: &Address,
    face_value: i128,
    maturity_timestamp: u64,
    metadata_hash: &BytesN<32>,
) {
    InvoiceMintedEvent {
        invoice_id,
        merchant: merchant.clone(),
        debtor: debtor.clone(),
        face_value,
        maturity_timestamp,
        metadata_hash: metadata_hash.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["verified"], data_format = "vec")]
pub struct InvoiceVerifiedEvent {
    #[topic]
    invoice_id: u64,
    verifier: Address,
    risk_tier: RiskTier,
}

pub fn emit_invoice_verified(env: &Env, invoice_id: u64, verifier: &Address, risk_tier: RiskTier) {
    InvoiceVerifiedEvent {
        invoice_id,
        verifier: verifier.clone(),
        risk_tier,
    }
    .publish(env);
}

#[contractevent(topics = ["status"], data_format = "vec")]
pub struct StatusUpdatedEvent {
    #[topic]
    invoice_id: u64,
    old_status: InvoiceStatus,
    new_status: InvoiceStatus,
}

pub fn emit_status_updated(
    env: &Env,
    invoice_id: u64,
    old_status: InvoiceStatus,
    new_status: InvoiceStatus,
) {
    StatusUpdatedEvent {
        invoice_id,
        old_status,
        new_status,
    }
    .publish(env);
}

#[contractevent(topics = ["transfer"], data_format = "vec")]
pub struct OwnershipTransferredEvent {
    #[topic]
    invoice_id: u64,
    from: Address,
    to: Address,
}

pub fn emit_ownership_transferred(env: &Env, invoice_id: u64, from: &Address, to: &Address) {
    OwnershipTransferredEvent {
        invoice_id,
        from: from.clone(),
        to: to.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["dispute"], data_format = "vec")]
pub struct DisputeEvent {
    #[topic]
    invoice_id: u64,
    #[topic]
    round: u32,
    debtor: Address,
    reason: u32,
}

pub fn emit_dispute(env: &Env, invoice_id: u64, round: u32, debtor: Address, reason: u32) {
    DisputeEvent {
        invoice_id,
        round,
        debtor,
        reason,
    }
    .publish(env);
}

#[contractevent(topics = ["resolved"], data_format = "vec")]
pub struct ResolvedEvent {
    #[topic]
    invoice_id: u64,
    #[topic]
    round: u32,
    caller: Address,
    cancel: bool,
}

pub fn emit_resolved(env: &Env, invoice_id: u64, round: u32, caller: Address, cancel: bool) {
    ResolvedEvent {
        invoice_id,
        round,
        caller,
        cancel,
    }
    .publish(env);
}
