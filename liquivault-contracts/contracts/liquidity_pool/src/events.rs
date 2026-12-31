use soroban_sdk::{contractevent, Address, Env};

#[contractevent(topics = ["p_init"], data_format = "single-value")]
pub struct PoolInitializedEvent {
    #[topic]
    admin: Address,
    usdc_token: Address,
}

pub fn emit_pool_initialized(env: &Env, admin: &Address, usdc_token: &Address) {
    PoolInitializedEvent {
        admin: admin.clone(),
        usdc_token: usdc_token.clone(),
    }
    .publish(env);
}

#[contractevent(topics = ["deposit"], data_format = "vec")]
pub struct DepositedEvent {
    #[topic]
    provider: Address,
    amount: i128,
    shares_minted: i128,
}

pub fn emit_deposited(env: &Env, provider: &Address, amount: i128, shares_minted: i128) {
    DepositedEvent {
        provider: provider.clone(),
        amount,
        shares_minted,
    }
    .publish(env);
}

#[contractevent(topics = ["withdraw"], data_format = "vec")]
pub struct WithdrawnEvent {
    #[topic]
    provider: Address,
    shares_burned: i128,
    usdc_returned: i128,
}

pub fn emit_withdrawn(env: &Env, provider: &Address, shares_burned: i128, usdc_returned: i128) {
    WithdrawnEvent {
        provider: provider.clone(),
        shares_burned,
        usdc_returned,
    }
    .publish(env);
}

#[contractevent(topics = ["allocate"], data_format = "vec")]
pub struct LiquidityAllocatedEvent {
    #[topic]
    escrow: Address,
    recipient: Address,
    principal: i128,
}

pub fn emit_liquidity_allocated(env: &Env, escrow: &Address, recipient: &Address, principal: i128) {
    LiquidityAllocatedEvent {
        escrow: escrow.clone(),
        recipient: recipient.clone(),
        principal,
    }
    .publish(env);
}

#[contractevent(topics = ["repaid"], data_format = "vec")]
pub struct LiquidityRepaidEvent {
    #[topic]
    escrow: Address,
    principal_repaid: i128,
    lp_yield: i128,
    protocol_cut: i128,
}

pub fn emit_liquidity_repaid(
    env: &Env,
    escrow: &Address,
    principal_repaid: i128,
    lp_yield: i128,
    protocol_cut: i128,
) {
    LiquidityRepaidEvent {
        escrow: escrow.clone(),
        principal_repaid,
        lp_yield,
        protocol_cut,
    }
    .publish(env);
}

#[contractevent(topics = ["j_deposit"], data_format = "vec")]
pub struct JuniorDepositedEvent {
    #[topic]
    provider: Address,
    amount: i128,
    shares_minted: i128,
}

pub fn emit_junior_deposited(env: &Env, provider: &Address, amount: i128, shares_minted: i128) {
    JuniorDepositedEvent {
        provider: provider.clone(),
        amount,
        shares_minted,
    }
    .publish(env);
}

#[contractevent(topics = ["j_withdrw"], data_format = "vec")]
pub struct JuniorWithdrawnEvent {
    #[topic]
    provider: Address,
    shares_burned: i128,
    usdc_returned: i128,
}

pub fn emit_junior_withdrawn(
    env: &Env,
    provider: &Address,
    shares_burned: i128,
    usdc_returned: i128,
) {
    JuniorWithdrawnEvent {
        provider: provider.clone(),
        shares_burned,
        usdc_returned,
    }
    .publish(env);
}

#[contractevent(topics = ["loss"], data_format = "vec")]
pub struct LossAbsorbedEvent {
    junior_loss: i128,
    senior_loss: i128,
}

pub fn emit_loss_absorbed(env: &Env, junior_loss: i128, senior_loss: i128) {
    LossAbsorbedEvent {
        junior_loss,
        senior_loss,
    }
    .publish(env);
}
