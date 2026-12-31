use crate::types::FactoringQuote;
use soroban_sdk::{contractevent, Address, Env};

#[contractevent(topics = ["e_init"], data_format = "vec")]
pub struct EscrowInitializedEvent {
    #[topic]
    admin: Address,
    registry: Address,
    pool: Address,
}

pub fn emit_escrow_initialized(env: &Env, admin: &Address, registry: &Address, pool: &Address) {
    EscrowInitializedEvent {
        admin: admin.clone(),
        registry: registry.clone(),
        pool: pool.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["factored"], data_format = "vec")]
pub struct InvoiceFactoredEvent {
    #[topic]
    invoice_id: u64,
    #[topic]
    merchant: Address,
    face_value: i128,
    net_payout: i128,
    total_discount: i128,
}

pub fn emit_invoice_factored(
    env: &Env,
    invoice_id: u64,
    merchant: &Address,
    quote: &FactoringQuote,
) {
    InvoiceFactoredEvent {
        invoice_id,
        merchant: merchant.clone(),
        face_value: quote.face_value,
        net_payout: quote.net_payout,
        total_discount: quote.total_discount,
    }
    .publish(env);
}

#[contractevent(topics = ["settled"], data_format = "vec")]
pub struct InvoiceSettledEvent {
    #[topic]
    invoice_id: u64,
    #[topic]
    payer: Address,
    face_value: i128,
    lp_yield: i128,
    protocol_cut: i128,
}

pub fn emit_invoice_settled(
    env: &Env,
    invoice_id: u64,
    payer: &Address,
    face_value: i128,
    lp_yield: i128,
    protocol_cut: i128,
) {
    InvoiceSettledEvent {
        invoice_id,
        payer: payer.clone(),
        face_value,
        lp_yield,
        protocol_cut,
    }
    .publish(env);
}

#[contractevent(topics = ["default"], data_format = "single-value")]
pub struct InvoiceDefaultedEvent {
    #[topic]
    invoice_id: u64,
    defaulted_principal: i128,
}

pub fn emit_invoice_defaulted(env: &Env, invoice_id: u64, defaulted_principal: i128) {
    InvoiceDefaultedEvent {
        invoice_id,
        defaulted_principal,
    }
    .publish(env);
}

#[contractevent(topics = ["paused"], data_format = "single-value")]
pub struct PausedChangedEvent {
    #[topic]
    admin: Address,
    paused: bool,
}

pub fn emit_paused_changed(env: &Env, admin: &Address, paused: bool) {
    PausedChangedEvent {
        admin: admin.clone(),
        paused,
    }
    .publish(env);
}

#[contractevent(topics = ["rate_upd"], data_format = "single-value")]
pub struct RateConfigUpdatedEvent {
    #[topic]
    admin: Address,
}

pub fn emit_rate_config_updated(env: &Env, admin: &Address) {
    RateConfigUpdatedEvent {
        admin: admin.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["adm_xfer"], data_format = "single-value")]
pub struct AdminTransferredEvent {
    #[topic]
    old_admin: Address,
    new_admin: Address,
}

pub fn emit_admin_transferred(env: &Env, old_admin: &Address, new_admin: &Address) {
    AdminTransferredEvent {
        old_admin: old_admin.clone(),
        new_admin: new_admin.clone(),
    }
    .publish(env);
}
