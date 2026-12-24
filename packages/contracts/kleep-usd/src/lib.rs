#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String};

/// KUSD: the stand-in test dollar used by Kleep on Stellar testnet.
/// Seven decimals, like classic Stellar issued assets.
pub const DECIMALS: u32 = 7;
/// 1,000 KUSD per faucet call.
pub const FAUCET_AMOUNT: i128 = 1_000 * 10_000_000;
/// About thirty days of ledgers.
pub const TTL_THRESHOLD: u32 = 200_000;
pub const TTL_EXTEND: u32 = 518_400;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    TotalSupply,
    Balance(Address),
}

#[contract]
pub struct KleepUsd;

#[contractimpl]
impl KleepUsd {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::TotalSupply, &0i128);
        extend_instance(&env);
    }

    pub fn decimals(_env: Env) -> u32 {
        DECIMALS
    }

    pub fn name(env: Env) -> String {
        String::from_str(&env, "Kleep USD (test dollar)")
    }

    pub fn symbol(env: Env) -> String {
        String::from_str(&env, "KUSD")
    }

    pub fn balance(env: Env, id: Address) -> i128 {
        get_balance(&env, &id)
    }

    pub fn total_supply(env: Env) -> i128 {
        env.storage()
            .instance()
            .get(&DataKey::TotalSupply)
            .unwrap_or(0)
    }

    /// Admin mint. Used to fund the underwriter pool and the keeper.
    pub fn mint(env: Env, to: Address, amount: i128) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();
        assert!(amount > 0, "amount must be positive");
        add_balance(&env, &to, amount);
        let supply: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalSupply)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalSupply, &(supply + amount));
        extend_instance(&env);
    }

    /// Public testnet faucet. Mints 1,000 KUSD to the caller-specified address.
    /// This is test play money, never a real dollar.
    pub fn faucet(env: Env, to: Address) -> i128 {
        add_balance(&env, &to, FAUCET_AMOUNT);
        let supply: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalSupply)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalSupply, &(supply + FAUCET_AMOUNT));
        extend_instance(&env);
        FAUCET_AMOUNT
    }

    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        assert!(amount >= 0, "amount must not be negative");
        let from_balance = get_balance(&env, &from);
        if amount > from_balance {
            panic!("insufficient balance");
        }
        if amount > 0 {
            set_balance(&env, &from, from_balance - amount);
            add_balance(&env, &to, amount);
        }
    }

    pub fn transfer_from(_env: Env, spender: Address, from: Address, to: Address, amount: i128) {
        // No allowances in this minimal test token: only the holder can move funds.
        let _ = spender;
        let _ = from;
        let _ = to;
        let _ = amount;
        panic!("allowance not supported");
    }

    pub fn approve(env: Env, from: Address, spender: Address, amount: i128) {
        let _ = env;
        let _ = from;
        let _ = spender;
        let _ = amount;
        panic!("allowance not supported");
    }

    pub fn allowance(env: Env, from: Address, spender: Address) -> i128 {
        let _ = env;
        let _ = from;
        let _ = spender;
        0
    }
}

fn extend_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}

fn get_balance(env: &Env, id: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Balance(id.clone()))
        .unwrap_or(0)
}

fn add_balance(env: &Env, id: &Address, amount: i128) {
    let current = get_balance(env, id);
    set_balance(env, id, current + amount);
}

fn set_balance(env: &Env, id: &Address, amount: i128) {
    let key = DataKey::Balance(id.clone());
    env.storage().persistent().set(&key, &amount);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    extend_instance(env);
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;

    #[test]
    fn mint_faucet_transfer_and_zero_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let alice = Address::generate(&env);
        let bob = Address::generate(&env);
        let id = env.register(KleepUsd, (&admin,));
        let client = KleepUsdClient::new(&env, &id);
        assert_eq!(client.balance(&alice), 0);
        client.mint(&alice, &(100 * 10_000_000));
        assert_eq!(client.balance(&alice), 1_000_000_000);
        client.transfer(&alice, &bob, &(40 * 10_000_000));
        assert_eq!(client.balance(&alice), 600_000_000);
        assert_eq!(client.balance(&bob), 400_000_000);
        client.faucet(&bob);
        assert_eq!(client.balance(&bob), 10_400_000_000);
        assert_eq!(client.total_supply(), 11_000_000_000);
        assert_eq!(client.decimals(), 7);
    }
}
