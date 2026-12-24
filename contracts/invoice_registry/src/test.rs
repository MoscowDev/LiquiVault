#![cfg(test)]

use crate::types::{InvoiceStatus, RiskTier};
use crate::{InvoiceRegistryContract, InvoiceRegistryContractClient};
use soroban_sdk::testutils::{Address as _, Ledger};
use soroban_sdk::{Address, BytesN, Env, String};

fn setup_env() -> (
    Env,
    InvoiceRegistryContractClient<'static>,
    Address,
    Address,
    Address,
    Address,
    Address,
    Address,
) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|li| {
        li.timestamp = 1_700_000_000;
    });

    let contract_id = env.register_contract(None, InvoiceRegistryContract);
    let client = InvoiceRegistryContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let verifier = Address::generate(&env);
    let escrow = Address::generate(&env);
    let merchant = Address::generate(&env);
    let debtor = Address::generate(&env);
    let currency = Address::generate(&env);

    client.initialize(&admin, &verifier, &escrow);

    (
        env, client, admin, verifier, escrow, merchant, debtor, currency,
    )
}

#[test]
fn archived_invoice_recovers_without_reissuing_or_losing_consent() {
    use crate::types::DataKey;
    use soroban_sdk::testutils::storage::Persistent;
    use soroban_sdk::Val;

    let (env, client, _, verifier, _, merchant, debtor, currency) = setup_env();
    let hash = BytesN::from_array(&env, &[17; 32]);
    let id = client.mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &50_000_000,
        &1_705_184_000,
        &hash,
        &String::from_str(&env, "ARCHIVE-1"),
        &RiskTier::TierB,
    );
    client.respond_invoice(&debtor, &id, &true);
    let original = client.get_invoice(&id);
    let key = DataKey::Invoice(id);
    // Model the host restoring the exact ledger value. SDK 21's test
    // environment does not execute a network RestoreFootprint transaction.
    let archived: Val = env.as_contract(&client.address, || {
        let store = env.storage().persistent();
        let value = store.get(&key).unwrap();
        store.remove(&key);
        value
    });
    assert!(client.try_get_invoice(&id).is_err());
    env.as_contract(&client.address, || {
        env.storage().persistent().set(&key, &archived);
    });
    assert_eq!(client.get_invoice(&id), original);
    env.as_contract(&client.address, || {
        assert!(env.storage().persistent().get_ttl(&key) >= crate::PERSISTENT_BUMP_AMOUNT);
    });
    client.verify_invoice(&verifier, &id, &RiskTier::TierA);
    assert_eq!(client.get_invoice(&id).status, InvoiceStatus::Verified);
}

#[test]
fn test_mint_and_verify_invoice_lifecycle() {
    let (env, client, _admin, verifier, escrow, merchant, debtor, currency) = setup_env();

    let metadata_hash = BytesN::from_array(&env, &[42u8; 32]);
    let inv_num = String::from_str(&env, "INV-2025-0001");
    let face_value = 50_000_0000000i128; // 50,000 USDC (7 decimals)
    let maturity = 1_700_000_000 + 86_400 * 60; // 60 days

    let invoice_id = client.mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &face_value,
        &maturity,
        &metadata_hash,
        &inv_num,
        &RiskTier::TierB,
    );
    assert_eq!(invoice_id, 1);

    let record = client.get_invoice(&invoice_id);
    assert_eq!(record.status, InvoiceStatus::Issued);
    assert_eq!(record.owner, merchant);
    assert_eq!(record.face_value, face_value);

    // Verify ownership & metadata hash
    assert!(client.verify_ownership(&invoice_id, &merchant));
    assert!(!client.verify_ownership(&invoice_id, &debtor));
    assert!(client.verify_metadata_hash(&invoice_id, &metadata_hash));

    // Verify invoice via oracle verifier and upgrade to TierA
    client.respond_invoice(&debtor, &invoice_id, &true);
    client.verify_invoice(&verifier, &invoice_id, &RiskTier::TierA);
    let verified_record = client.get_invoice(&invoice_id);
    assert_eq!(verified_record.status, InvoiceStatus::Verified);
    assert_eq!(verified_record.risk_tier, RiskTier::TierA);

    // Mark factored by authorized escrow
    client.mark_factored(&escrow, &invoice_id);
    let factored_record = client.get_invoice(&invoice_id);
    assert_eq!(factored_record.status, InvoiceStatus::Factored);
    assert_eq!(factored_record.owner, escrow);

    // Mark settled by authorized escrow
    client.mark_settled(&escrow, &invoice_id);
    let settled_record = client.get_invoice(&invoice_id);
    assert_eq!(settled_record.status, InvoiceStatus::Settled);
}

#[test]
fn test_reject_invalid_maturity_or_unauthorized_escrow() {
    let (env, client, _admin, verifier, _escrow, merchant, debtor, currency) = setup_env();
    let metadata_hash = BytesN::from_array(&env, &[7u8; 32]);
    let inv_num = String::from_str(&env, "INV-2025-0002");

    // Past maturity must fail
    let res = client.try_mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &10_000_0000000i128,
        &1_699_000_000,
        &metadata_hash,
        &inv_num,
        &RiskTier::TierB,
    );
    assert!(res.is_err());

    // Valid mint
    let invoice_id = client.mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &10_000_0000000i128,
        &(1_700_000_000 + 86_400 * 30),
        &metadata_hash,
        &inv_num,
        &RiskTier::TierB,
    );
    client.respond_invoice(&debtor, &invoice_id, &true);
    client.verify_invoice(&verifier, &invoice_id, &RiskTier::TierB);

    // Unauthorized caller trying to mark factored must fail
    let attacker = Address::generate(&env);
    let unauthorized_res = client.try_mark_factored(&attacker, &invoice_id);
    assert!(unauthorized_res.is_err());
}

#[test]
fn test_debtor_and_merchant_cannot_verify_own_invoice() {
    let (env, client, admin, verifier, _escrow, merchant, debtor, currency) = setup_env();
    let invoice_id = client.mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &10_000_0000000i128,
        &(1_700_000_000 + 86_400 * 30),
        &BytesN::from_array(&env, &[1u8; 32]),
        &String::from_str(&env, "INV-F1"),
        &RiskTier::TierC,
    );

    // Regression for F-1: debtor (chosen by the merchant) must not be able to verify.
    assert!(client
        .try_verify_invoice(&debtor, &invoice_id, &RiskTier::TierA)
        .is_err());
    assert!(client
        .try_verify_invoice(&merchant, &invoice_id, &RiskTier::TierA)
        .is_err());
    assert_eq!(
        client.get_invoice(&invoice_id).status,
        InvoiceStatus::Issued
    );

    // Admin and verifier still can.
    client.respond_invoice(&debtor, &invoice_id, &true);
    client.verify_invoice(&admin, &invoice_id, &RiskTier::TierB);
    assert_eq!(
        client.get_invoice(&invoice_id).status,
        InvoiceStatus::Verified
    );
    let _ = verifier;
}

#[test]
fn test_only_escrow_can_default_factored_invoice() {
    let (env, client, admin, verifier, escrow, merchant, debtor, currency) = setup_env();
    let id = client.mint_invoice(
        &merchant,
        &debtor,
        &currency,
        &1000,
        &1_800_000_000,
        &BytesN::from_array(&env, &[9; 32]),
        &String::from_str(&env, "DEFAULT"),
        &RiskTier::TierB,
    );
    client.respond_invoice(&debtor, &id, &true);
    client.verify_invoice(&verifier, &id, &RiskTier::TierB);
    client.mark_factored(&escrow, &id);
    assert_eq!(
        client.try_mark_defaulted(&admin, &id),
        Err(Ok(crate::errors::RegistryError::Unauthorized))
    );
    assert_eq!(client.get_invoice(&id).status, InvoiceStatus::Factored);
    client.mark_defaulted(&escrow, &id);
    assert_eq!(client.get_invoice(&id).status, InvoiceStatus::Defaulted);
}

#[test]
fn test_registry_admin_transfer_and_upgrade_authorization() {
    let (env, client, admin, _verifier, _escrow, merchant, _debtor, _currency) = setup_env();
    assert!(client.try_transfer_admin(&merchant, &admin).is_err());
    assert!(client
        .try_upgrade(&merchant, &BytesN::from_array(&env, &[0; 32]))
        .is_err());
    client.transfer_admin(&admin, &merchant);
    assert!(client.try_set_paused(&admin, &true).is_err());
    client.set_paused(&merchant, &true);
}

#[test]
fn repeated_document_is_scoped_to_issuer_and_preserves_ids() {
    let (env, client, _, _, _, merchant, debtor, currency) = setup_env();
    let issue = |issuer: &Address, byte: u8, number: &str| {
        client.try_mint_invoice(
            issuer,
            &debtor,
            &currency,
            &100,
            &1_800_000_000,
            &BytesN::from_array(&env, &[byte; 32]),
            &String::from_str(&env, number),
            &RiskTier::TierB,
        )
    };
    assert_eq!(issue(&merchant, 1, "A"), Ok(Ok(1)));
    assert_eq!(
        issue(&merchant, 1, "B"),
        Err(Ok(crate::errors::RegistryError::DuplicateDocument))
    );
    assert_eq!(issue(&merchant, 2, "B"), Ok(Ok(2)));
    assert_eq!(issue(&Address::generate(&env), 1, "C"), Ok(Ok(3)));
}

#[test]
fn debtor_decision_is_authorized_final_and_required() {
    use crate::errors::RegistryError::{InvalidStatusTransition, Unauthorized};
    let (env, c, admin, verifier, escrow, merchant, debtor, token) = setup_env();
    let issue = |n| {
        c.mint_invoice(
            &merchant,
            &debtor,
            &token,
            &100,
            &1_800_000_000,
            &BytesN::from_array(&env, &[n; 32]),
            &String::from_str(&env, "A"),
            &RiskTier::TierA,
        )
    };
    let id = issue(1);
    assert_eq!(
        c.try_verify_invoice(&admin, &id, &RiskTier::TierA),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(
        c.try_respond_invoice(&merchant, &id, &true),
        Err(Ok(Unauthorized))
    );
    c.respond_invoice(&debtor, &id, &false);
    assert_eq!(env.auths()[0].0, debtor);
    assert_eq!(c.get_invoice(&id).status, InvoiceStatus::Rejected);
    assert_eq!(
        c.try_transfer_ownership(&merchant, &admin, &id),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(
        c.try_respond_invoice(&debtor, &id, &true),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(
        c.try_verify_invoice(&verifier, &id, &RiskTier::TierA),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(
        c.try_mark_factored(&escrow, &id),
        Err(Ok(InvalidStatusTransition))
    );
    let next = issue(2);
    c.respond_invoice(&debtor, &next, &true);
    assert_eq!(c.get_status_code(&next), 5);
    assert_eq!(
        c.try_respond_invoice(&merchant, &next, &false),
        Err(Ok(Unauthorized))
    );
    assert_eq!(
        c.try_respond_invoice(&debtor, &next, &false),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(c.get_invoice(&next).status, InvoiceStatus::Acknowledged);
    assert_eq!(
        c.try_respond_invoice(&debtor, &next, &true),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(
        c.try_mark_factored(&escrow, &next),
        Err(Ok(InvalidStatusTransition))
    );
    assert_eq!(c.get_debtor_invoices(&debtor, &0).get(0), Some(next));
    assert_eq!(c.get_debtor_invoices(&debtor, &1).get(0), Some(id));
    assert!(c.get_debtor_invoices(&merchant, &0).is_empty());
}

#[test]
fn disputes_freeze_financing_and_require_fresh_consent() {
    use crate::errors::RegistryError::{
        InvalidDisputeReason, InvalidStatusTransition, Unauthorized,
    };
    let (env, c, admin, verifier, escrow, merchant, debtor, token) = setup_env();
    let id = c.mint_invoice(
        &merchant,
        &debtor,
        &token,
        &100,
        &1_800_000_000,
        &BytesN::from_array(&env, &[8; 32]),
        &String::from_str(&env, "D"),
        &RiskTier::TierA,
    );
    let blocked = Err(Ok(InvalidStatusTransition));
    assert_eq!(c.try_open_dispute(&debtor, &id, &1), blocked);
    c.respond_invoice(&debtor, &id, &true);
    assert_eq!(
        c.try_open_dispute(&merchant, &id, &1),
        Err(Ok(Unauthorized))
    );
    assert_eq!(
        c.try_open_dispute(&debtor, &id, &0),
        Err(Ok(InvalidDisputeReason))
    );
    c.open_dispute(&debtor, &id, &1);
    assert_eq!(env.auths()[0].0, debtor);
    assert_eq!(c.get_dispute(&id), (1, 1));
    assert_eq!(
        c.try_verify_invoice(&verifier, &id, &RiskTier::TierA),
        blocked
    );
    assert_eq!(c.try_open_dispute(&debtor, &id, &2), blocked);
    assert_eq!(c.try_transfer_ownership(&merchant, &admin, &id), blocked);
    assert_eq!(
        c.try_resolve_dispute(&merchant, &id, &1, &true),
        Err(Ok(Unauthorized))
    );
    c.resolve_dispute(&admin, &id, &1, &false);
    assert_eq!(c.get_invoice(&id).status, InvoiceStatus::Issued);
    assert_eq!(
        c.try_verify_invoice(&verifier, &id, &RiskTier::TierA),
        blocked
    );
    c.respond_invoice(&debtor, &id, &true);
    c.verify_invoice(&verifier, &id, &RiskTier::TierA);
    c.open_dispute(&debtor, &id, &3);
    assert_eq!(c.get_dispute(&id), (2, 3));
    assert_eq!(c.try_mark_factored(&escrow, &id), blocked);
    assert_eq!(c.try_resolve_dispute(&admin, &id, &1, &true), blocked);
    c.resolve_dispute(&verifier, &id, &2, &true);
    assert_eq!(c.get_invoice(&id).status, InvoiceStatus::Cancelled);
    assert_eq!(c.try_respond_invoice(&debtor, &id, &true), blocked);
    assert_eq!(c.try_resolve_dispute(&admin, &id, &2, &false), blocked);
    assert_eq!(c.try_transfer_ownership(&merchant, &admin, &id), blocked);
}
