#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, token::TokenClient, Address, Env, Symbol,
    Vec,
};

/// One Reflector tick is five minutes.
pub const TICK: u64 = 300;
/// A claim window is ten five-minute ticks.
pub const WINDOW_TICKS: u32 = 10;
/// Ten ticks, indexed 0..=9.
pub const WINDOW_SPAN: u64 = TICK * (WINDOW_TICKS as u64 - 1);
/// A payout needs at least eight of the ten readings.
pub const MIN_READINGS: u32 = 8;
/// The newest oracle tick must be no more than ten minutes old to buy.
pub const MAX_PRICE_AGE: u64 = 600;
/// Real-market buys need the last ten ticks at or above this price
/// ($0.995 with Reflector's 14 decimals), with at least eight present.
pub const MIN_SHAKY_PRICE: i128 = 99_500_000_000_000;
/// Claims stay open for six hours after the policy ends.
pub const CLAIM_GRACE: u64 = 6 * 60 * 60;
/// Touched markets/policies/free/reserved entries are extended to thirty days
/// whenever their remaining TTL falls under this threshold. Testnet's default
/// minimum persistent TTL is about seven days (120,960 ledgers), which is
/// shorter than a seven-day policy plus the six-hour claim window.
pub const TTL_THRESHOLD: u32 = 200_000;
pub const TTL_EXTEND: u32 = 518_400;

/// Reflector asset identifier, matching the oracle's own enum.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Asset {
    Stellar(Address),
    Other(Symbol),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PriceData {
    pub price: i128,
    pub timestamp: u64,
}

#[soroban_sdk::contractclient(name = "ReflectorClient")]
pub trait Reflector {
    fn price(asset: Asset, timestamp: u64) -> Option<PriceData>;
    fn lastprice(asset: Asset) -> Option<PriceData>;
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotAligned = 1,
    TooEarly = 2,
    WindowNotFinished = 3,
    ClaimClosed = 4,
    NotEnoughReadings = 5,
    PriceHeld = 6,
    AlreadyPaid = 7,
    AlreadyBelowFloor = 8,
    StalePrice = 9,
    PoolShort = 10,
    PriceShaky = 11,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum PolicyStatus {
    Open,
    Paid,
    Released,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Market {
    pub id: u32,
    pub underwriter: Address,
    pub asset: Asset,
    pub floor: i128,
    pub fee_bps: u32,
    pub waiting_time: u64,
    pub cover_length: u64,
    pub is_demo: bool,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Policy {
    pub id: u32,
    pub owner: Address,
    pub market_id: u32,
    pub cover: i128,
    pub fee: i128,
    pub bought_at: u64,
    pub eligible_from: u64,
    pub ends_at: u64,
    pub claim_deadline: u64,
    pub status: PolicyStatus,
    pub paid_at: u64,
    pub claimed_window: u64,
    pub released_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PoolInfo {
    pub free: i128,
    pub reserved: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Reading {
    pub timestamp: u64,
    pub found: bool,
    pub price: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ClaimPreview {
    pub policy_id: u32,
    pub window_start: u64,
    pub found: u32,
    pub missing: u32,
    pub readings: Vec<Reading>,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Token,
    Oracle,
    MarketCount,
    PolicyCount,
    Market(u32),
    Policy(u32),
    Free(u32),
    Reserved(u32),
}

#[contract]
pub struct Kleep;

#[contractimpl]
impl Kleep {
    /// One-time construction. There is no upgrade and no setter for the
    /// admin, token, oracle, a market's terms, or reserved money.
    pub fn __constructor(env: Env, admin: Address, token: Address, oracle: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Oracle, &oracle);
        env.storage().instance().set(&DataKey::MarketCount, &0u32);
        env.storage().instance().set(&DataKey::PolicyCount, &0u32);
        extend_instance(&env);
    }

    /// Admin only. All market terms are fixed here for the market's lifetime.
    /// In v1 the admin is also the market underwriter.
    pub fn create_market(
        env: Env,
        asset: Asset,
        floor: i128,
        fee_bps: u32,
        waiting_time: u64,
        cover_length: u64,
        is_demo: bool,
    ) -> u32 {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        assert!(floor > 0, "floor must be positive");
        assert!(fee_bps <= 10_000, "fee bps too high");
        assert!(cover_length > 0, "cover length must be positive");

        let id = next_id(&env, &DataKey::MarketCount);
        let market = Market {
            id,
            underwriter: admin,
            asset,
            floor,
            fee_bps,
            waiting_time,
            cover_length,
            is_demo,
            created_at: env.ledger().timestamp(),
        };
        set_market(&env, &market);
        set_free(&env, id, 0);
        set_reserved(&env, id, 0);
        id
    }

    /// The market's underwriter adds free money to the pool.
    pub fn deposit(env: Env, market: u32, amount: i128) {
        let market = load_market(&env, market);
        market.underwriter.require_auth();
        assert!(amount > 0, "amount must be positive");
        token_client(&env).transfer(
            &market.underwriter,
            &env.current_contract_address(),
            &amount,
        );
        set_free(&env, market.id, get_free(&env, market.id) + amount);
        extend_instance(&env);
    }

    /// The market's underwriter withdraws free money only.
    pub fn withdraw(env: Env, market: u32, amount: i128) -> Result<(), Error> {
        let market = load_market(&env, market);
        market.underwriter.require_auth();
        assert!(amount > 0, "amount must be positive");

        let free = get_free(&env, market.id);
        if amount > free {
            return Err(Error::PoolShort);
        }
        set_free(&env, market.id, free - amount);
        token_client(&env).transfer(
            &env.current_contract_address(),
            &market.underwriter,
            &amount,
        );
        extend_instance(&env);
        Ok(())
    }

    /// Buyer pays the fee and the pool reserves the full cover for them.
    pub fn buy(env: Env, buyer: Address, market: u32, cover: i128) -> Result<u32, Error> {
        buyer.require_auth();
        assert!(cover > 0, "cover must be positive");

        let market = load_market(&env, market);
        let now = env.ledger().timestamp();
        let oracle = ReflectorClient::new(&env, &get_oracle(&env));
        let latest = match oracle.lastprice(&market.asset) {
            Some(price) => price,
            None => return Err(Error::StalePrice),
        };

        if now.saturating_sub(latest.timestamp) > MAX_PRICE_AGE {
            return Err(Error::StalePrice);
        }
        // Real markets only. Demo markets skip both buy-time checks
        // (AlreadyBelowFloor and PriceShaky); stale-price, solvency and every
        // claim rule still apply to every market.
        if !market.is_demo {
            if latest.price < market.floor {
                return Err(Error::AlreadyBelowFloor);
            }
            // PriceShaky: read the ten ticks ending at the newest oracle tick.
            // Any found reading below $0.995, or fewer than eight readings,
            // rejects the buy.
            let mut recent_found = 0u32;
            let mut shaky = false;
            for i in 0u32..WINDOW_TICKS {
                let back = (i as u64) * TICK;
                let ts = match latest.timestamp.checked_sub(back) {
                    Some(ts) => ts,
                    None => break,
                };
                if let Some(reading) = oracle.price(&market.asset, &ts) {
                    recent_found += 1;
                    if reading.price < MIN_SHAKY_PRICE {
                        shaky = true;
                    }
                }
            }
            if recent_found < MIN_READINGS || shaky {
                return Err(Error::PriceShaky);
            }
        }

        let fee = cover * (market.fee_bps as i128) / 10_000;
        let free = get_free(&env, market.id);
        if cover > free {
            return Err(Error::PoolShort);
        }

        if fee > 0 {
            token_client(&env).transfer(&buyer, &env.current_contract_address(), &fee);
        }

        set_free(&env, market.id, free - cover + fee);
        set_reserved(&env, market.id, get_reserved(&env, market.id) + cover);

        let policy_id = next_id(&env, &DataKey::PolicyCount);
        let eligible_from = first_tick_at_or_after(bought_at_plus(&env, now, market.waiting_time));
        let ends_at = now.saturating_add(market.cover_length);
        let claim_deadline = ends_at.saturating_add(CLAIM_GRACE);
        let policy = Policy {
            id: policy_id,
            owner: buyer,
            market_id: market.id,
            cover,
            fee,
            bought_at: now,
            eligible_from,
            ends_at,
            claim_deadline,
            status: PolicyStatus::Open,
            paid_at: 0,
            claimed_window: 0,
            released_at: 0,
        };
        set_policy(&env, &policy);
        Ok(policy_id)
    }

    /// Anyone can call. Pays the policy owner the full cover if the window
    /// satisfies every payout rule.
    pub fn claim(env: Env, policy_id: u32, window_start: u64) -> Result<i128, Error> {
        let mut policy = load_policy(&env, policy_id);
        if policy.status != PolicyStatus::Open {
            return Err(Error::AlreadyPaid);
        }
        if window_start % TICK != 0 {
            return Err(Error::NotAligned);
        }
        if window_start < policy.eligible_from {
            return Err(Error::TooEarly);
        }

        let last_tick = match window_start.checked_add(WINDOW_SPAN) {
            Some(tick) => tick,
            None => return Err(Error::ClaimClosed),
        };
        if last_tick > policy.ends_at {
            return Err(Error::ClaimClosed);
        }

        let now = env.ledger().timestamp();
        if now <= last_tick {
            return Err(Error::WindowNotFinished);
        }
        if now > policy.claim_deadline {
            return Err(Error::ClaimClosed);
        }

        let market = load_market(&env, policy.market_id);
        let oracle = ReflectorClient::new(&env, &get_oracle(&env));
        let mut found = 0u32;
        let mut breach = false;
        for i in 0u32..WINDOW_TICKS {
            let ts = window_start + (i as u64) * TICK;
            if let Some(reading) = oracle.price(&market.asset, &ts) {
                found += 1;
                if reading.price >= market.floor {
                    breach = true;
                }
            }
        }
        if found < MIN_READINGS {
            return Err(Error::NotEnoughReadings);
        }
        if breach {
            return Err(Error::PriceHeld);
        }

        let reserved = get_reserved(&env, market.id);
        if reserved < policy.cover {
            return Err(Error::PoolShort);
        }

        set_reserved(&env, market.id, reserved - policy.cover);
        policy.status = PolicyStatus::Paid;
        policy.paid_at = now;
        policy.claimed_window = window_start;
        set_policy(&env, &policy);

        token_client(&env).transfer(
            &env.current_contract_address(),
            &policy.owner,
            &policy.cover,
        );
        extend_instance(&env);
        Ok(policy.cover)
    }

    /// Anyone can call after the claim deadline. Reserved money goes back to
    /// the market's free pool; only the underwriter can later withdraw it.
    pub fn release(env: Env, policy_id: u32) -> Result<i128, Error> {
        let mut policy = load_policy(&env, policy_id);
        let now = env.ledger().timestamp();
        if now <= policy.claim_deadline {
            return Err(Error::TooEarly);
        }
        if policy.status != PolicyStatus::Open {
            return Err(Error::AlreadyPaid);
        }

        let reserved = get_reserved(&env, policy.market_id);
        if reserved < policy.cover {
            return Err(Error::PoolShort);
        }
        set_reserved(&env, policy.market_id, reserved - policy.cover);
        set_free(
            &env,
            policy.market_id,
            get_free(&env, policy.market_id) + policy.cover,
        );
        policy.status = PolicyStatus::Released;
        policy.released_at = now;
        set_policy(&env, &policy);
        extend_instance(&env);
        Ok(policy.cover)
    }

    pub fn get_market(env: Env, market: u32) -> Market {
        load_market(&env, market)
    }

    pub fn get_policy(env: Env, policy: u32) -> Policy {
        load_policy(&env, policy)
    }

    /// Reads all ten ticks for a policy's asset. Missing ticks have
    /// `found = false`, `price = 0`.
    pub fn preview_claim(env: Env, policy_id: u32, window_start: u64) -> ClaimPreview {
        let policy = load_policy(&env, policy_id);
        let market = load_market(&env, policy.market_id);
        let oracle = ReflectorClient::new(&env, &get_oracle(&env));
        let mut readings = Vec::new(&env);
        let mut found = 0u32;
        for i in 0u32..WINDOW_TICKS {
            let ts = window_start + (i as u64) * TICK;
            match oracle.price(&market.asset, &ts) {
                Some(reading) => {
                    found += 1;
                    readings.push_back(Reading {
                        timestamp: ts,
                        found: true,
                        price: reading.price,
                    });
                }
                None => readings.push_back(Reading {
                    timestamp: ts,
                    found: false,
                    price: 0,
                }),
            }
        }
        ClaimPreview {
            policy_id,
            window_start,
            found,
            missing: WINDOW_TICKS - found,
            readings,
        }
    }

    pub fn get_market_count(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::MarketCount)
            .unwrap_or(0)
    }

    pub fn get_policy_count(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::PolicyCount)
            .unwrap_or(0)
    }

    pub fn get_pool(env: Env, market: u32) -> PoolInfo {
        PoolInfo {
            free: get_free(&env, market),
            reserved: get_reserved(&env, market),
        }
    }
}

fn first_tick_at_or_after(ts: u64) -> u64 {
    let remainder = ts % TICK;
    if remainder == 0 {
        ts
    } else {
        ts.saturating_add(TICK - remainder)
    }
}

fn bought_at_plus(env: &Env, now: u64, waiting_time: u64) -> u64 {
    let _ = env;
    now.saturating_add(waiting_time)
}

fn token_client(env: &Env) -> TokenClient<'_> {
    let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
    TokenClient::new(env, &token)
}

fn get_oracle(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Oracle).unwrap()
}

fn extend_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}

fn next_id(env: &Env, key: &DataKey) -> u32 {
    let next: u32 = env.storage().instance().get(key).unwrap_or(0) + 1;
    env.storage().instance().set(key, &next);
    extend_instance(env);
    next
}

fn load_market(env: &Env, id: u32) -> Market {
    env.storage()
        .persistent()
        .get(&DataKey::Market(id))
        .unwrap()
}

fn set_market(env: &Env, market: &Market) {
    let key = DataKey::Market(market.id);
    env.storage().persistent().set(&key, market);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn load_policy(env: &Env, id: u32) -> Policy {
    env.storage()
        .persistent()
        .get(&DataKey::Policy(id))
        .unwrap()
}

fn set_policy(env: &Env, policy: &Policy) {
    let key = DataKey::Policy(policy.id);
    env.storage().persistent().set(&key, policy);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn get_free(env: &Env, market: u32) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Free(market))
        .unwrap_or(0)
}

fn set_free(env: &Env, market: u32, amount: i128) {
    let key = DataKey::Free(market);
    env.storage().persistent().set(&key, &amount);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn get_reserved(env: &Env, market: u32) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Reserved(market))
        .unwrap_or(0)
}

fn set_reserved(env: &Env, market: u32, amount: i128) {
    let key = DataKey::Reserved(market);
    env.storage().persistent().set(&key, &amount);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        symbol_short,
        testutils::{Address as _, Ledger as _},
        token::StellarAssetClient,
        Env,
    };

    const UNIT: i128 = 10_000_000; // 7 decimal test-dollar units
    const FLOOR: i128 = 98_000_000_000_000; // $0.98, Reflector 14 decimals
    const ABOVE: i128 = 99_000_000_000_000; // $0.99, above floor but below $0.995
    const BELOW: i128 = 97_000_000_000_000; // $0.97
    const HEALTHY: i128 = 99_700_000_000_000; // $0.997, real-market buy allowed
    const SHAKY: i128 = 99_400_000_000_000; // $0.994, below the $0.995 buy threshold
    const T0: u64 = 1_800_000_000; // aligned to 300s
    const BUY_AT: u64 = T0 + 37;
    const DAY: u64 = 24 * 60 * 60;

    #[contracttype]
    #[derive(Clone)]
    enum StubKey {
        Price(Asset, u64),
        Last(Asset),
    }

    #[contract]
    pub struct StubOracle;

    #[contractimpl]
    impl StubOracle {
        pub fn set_price(env: Env, asset: Asset, timestamp: u64, price: i128) {
            env.storage()
                .persistent()
                .set(&StubKey::Price(asset, timestamp), &price);
        }

        pub fn set_last(env: Env, asset: Asset, timestamp: u64, price: i128) {
            env.storage()
                .persistent()
                .set(&StubKey::Last(asset), &PriceData { price, timestamp });
        }

        pub fn price(env: Env, asset: Asset, timestamp: u64) -> Option<PriceData> {
            env.storage()
                .persistent()
                .get::<_, i128>(&StubKey::Price(asset, timestamp))
                .map(|price| PriceData { price, timestamp })
        }

        pub fn lastprice(env: Env, asset: Asset) -> Option<PriceData> {
            env.storage().persistent().get(&StubKey::Last(asset))
        }
    }

    struct Setup {
        env: Env,
        contract: Address,
        oracle: Address,
        token: Address,
        admin: Address,
        buyer: Address,
        usdc: u32,
        xlm: u32,
    }

    fn setup() -> Setup {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(BUY_AT);

        let admin = Address::generate(&env);
        let buyer = Address::generate(&env);
        let token_admin_addr = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(token_admin_addr);
        let token = sac.address();
        let token_admin = StellarAssetClient::new(&env, &token);
        token_admin.mint(&admin, &(10_000 * UNIT));
        token_admin.mint(&buyer, &(1_000 * UNIT));

        let oracle = env.register(StubOracle, ());
        let contract = env.register(Kleep, (&admin, &token, &oracle));
        let client = KleepClient::new(&env, &contract);

        let usdc = client.create_market(
            &Asset::Other(symbol_short!("USDC")),
            &FLOOR,
            &100u32,
            &DAY,
            &(7u64 * 24 * 60 * 60),
            &false,
        );
        let xlm = client.create_market(
            &Asset::Other(symbol_short!("XLM")),
            &50_000_000_000_000i128,
            &100u32,
            &0u64,
            &(24u64 * 60 * 60),
            &true,
        );
        client.deposit(&usdc, &(1_000 * UNIT));
        client.deposit(&xlm, &(1_000 * UNIT));

        Setup {
            env,
            contract,
            oracle,
            token,
            admin,
            buyer,
            usdc,
            xlm,
        }
    }

    fn client(s: &Setup) -> KleepClient<'_> {
        KleepClient::new(&s.env, &s.contract)
    }

    fn oracle(s: &Setup) -> StubOracleClient<'_> {
        StubOracleClient::new(&s.env, &s.oracle)
    }

    fn set_time(s: &Setup, ts: u64) {
        s.env.ledger().set_timestamp(ts);
    }

    fn usdc_asset() -> Asset {
        Asset::Other(symbol_short!("USDC"))
    }

    fn xlm_asset() -> Asset {
        Asset::Other(symbol_short!("XLM"))
    }

    fn set_last(s: &Setup, asset: Asset, ts: u64, price: i128) {
        oracle(s).set_last(&asset, &ts, &price);
    }

    /// Fill `count` ticks starting at `start`, each at `price`.
    fn fill_ticks(s: &Setup, asset: Asset, start: u64, count: u32, price: i128) {
        for i in 0..count {
            oracle(s).set_price(&asset, &(start + i as u64 * TICK), &price);
        }
    }

    /// Fill `count` recent ticks ending at `latest_ts`, each at `price`.
    fn seed_recent(s: &Setup, asset: Asset, latest_ts: u64, count: u32, price: i128) {
        for i in 0..count {
            oracle(s).set_price(&asset, &(latest_ts - i as u64 * TICK), &price);
        }
    }

    /// A real-market buyer needs a fresh newest tick and ten healthy recent
    /// readings at or above $0.995.
    fn seed_healthy_real(s: &Setup) {
        seed_recent(s, usdc_asset(), BUY_AT, 10, HEALTHY);
        set_last(s, usdc_asset(), BUY_AT, HEALTHY);
    }

    fn buy_ready(s: &Setup) -> u32 {
        seed_healthy_real(s);
        client(s).buy(&s.buyer, &s.usdc, &(100 * UNIT))
    }

    #[test]
    fn test_1_buy_while_below_floor_is_rejected() {
        let s = setup();
        set_last(&s, usdc_asset(), BUY_AT, BELOW);
        let res = client(&s).try_buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(res, Err(Ok(Error::AlreadyBelowFloor)));
    }

    #[test]
    fn test_2_claim_with_pre_purchase_prices_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let old_window = policy.eligible_from - TICK;
        fill_ticks(&s, usdc_asset(), old_window, 10, BELOW);
        set_time(&s, old_window + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &old_window);
        assert_eq!(res, Err(Ok(Error::TooEarly)));
    }

    #[test]
    fn test_3_seven_readings_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 7, BELOW);
        set_time(&s, w + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::NotEnoughReadings)));
    }

    #[test]
    fn test_4_one_reading_above_floor_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, BELOW);
        oracle(&s).set_price(&usdc_asset(), &(w + 4 * TICK), &ABOVE);
        set_time(&s, w + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::PriceHeld)));
    }

    #[test]
    fn test_5_claim_twice_second_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, BELOW);
        set_time(&s, w + WINDOW_SPAN + 1);
        let token = TokenClient::new(&s.env, &s.token);
        let before = token.balance(&s.buyer);
        let paid = client(&s).claim(&policy_id, &w);
        assert_eq!(paid, 100 * UNIT);
        assert_eq!(token.balance(&s.buyer), before + 100 * UNIT);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::AlreadyPaid)));
    }

    #[test]
    fn test_6_release_before_deadline_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        set_time(&s, policy.claim_deadline);
        let res = client(&s).try_release(&policy_id);
        assert_eq!(res, Err(Ok(Error::TooEarly)));
    }

    #[test]
    fn test_7_withdraw_cannot_touch_reserved_money() {
        let s = setup();
        let _policy_id = buy_ready(&s);
        let pool = client(&s).get_pool(&s.usdc);
        // Pool started with 1000, reserved 100, and received a 1% fee (1).
        assert_eq!(pool.reserved, 100 * UNIT);
        assert_eq!(pool.free, 901 * UNIT);
        let res = client(&s).try_withdraw(&s.usdc, &(901 * UNIT + 1));
        assert_eq!(res, Err(Ok(Error::PoolShort)));
        client(&s).withdraw(&s.usdc, &(901 * UNIT));
        let pool = client(&s).get_pool(&s.usdc);
        assert_eq!(pool.free, 0);
        assert_eq!(pool.reserved, 100 * UNIT);
    }

    #[test]
    fn test_8_misaligned_and_future_windows_are_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, BELOW);
        set_time(&s, w + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &(w + 1));
        assert_eq!(res, Err(Ok(Error::NotAligned)));

        set_time(&s, w + WINDOW_SPAN);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::WindowNotFinished)));
    }

    #[test]
    fn test_9_two_policies_cannot_reserve_same_money() {
        let s = setup();
        seed_healthy_real(&s);
        // Deposit only 60 more so total free is 1060 before buys.
        client(&s).deposit(&s.usdc, &(60 * UNIT));
        client(&s).buy(&s.buyer, &s.usdc, &(600 * UNIT));
        // Fee on the first buy was 6; free = 1060 - 600 + 6 = 466.
        let res = client(&s).try_buy(&s.buyer, &s.usdc, &(467 * UNIT));
        assert_eq!(res, Err(Ok(Error::PoolShort)));
        client(&s).buy(&s.buyer, &s.usdc, &(400 * UNIT));
        let pool = client(&s).get_pool(&s.usdc);
        assert_eq!(pool.reserved, 1_000 * UNIT);
    }

    #[test]
    fn test_10_healthy_usdc_policy_cannot_be_claimed() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, ABOVE);
        set_time(&s, w + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::PriceHeld)));
    }

    #[test]
    fn test_eight_readings_all_below_floor_pays() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        // Only eight readings exist; missing ticks are not breaches.
        fill_ticks(&s, usdc_asset(), w, 8, BELOW);
        set_time(&s, w + WINDOW_SPAN + 1);
        let preview = client(&s).preview_claim(&policy_id, &w);
        assert_eq!(preview.found, 8);
        assert_eq!(preview.missing, 2);
        assert_eq!(preview.readings.len(), 10);
        assert!(!preview.readings.get(8).unwrap().found);

        let token = TokenClient::new(&s.env, &s.token);
        let before = token.balance(&s.buyer);
        let paid = client(&s).claim(&policy_id, &w);
        assert_eq!(paid, 100 * UNIT);
        assert_eq!(token.balance(&s.buyer), before + 100 * UNIT);
        let policy = client(&s).get_policy(&policy_id);
        assert_eq!(policy.status, PolicyStatus::Paid);
        assert_eq!(policy.claimed_window, w);
    }

    #[test]
    fn test_equality_with_floor_is_not_below() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, FLOOR);
        set_time(&s, w + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::PriceHeld)));
    }

    #[test]
    fn test_stale_price_is_rejected_on_buy() {
        let s = setup();
        set_last(&s, usdc_asset(), BUY_AT - MAX_PRICE_AGE - 1, ABOVE);
        let res = client(&s).try_buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(res, Err(Ok(Error::StalePrice)));
    }

    #[test]
    fn test_release_after_deadline_returns_cover_to_free_pool() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        set_time(&s, policy.claim_deadline + 1);
        let released = client(&s).release(&policy_id);
        assert_eq!(released, 100 * UNIT);
        let pool = client(&s).get_pool(&s.usdc);
        assert_eq!(pool.free, 1_001 * UNIT);
        assert_eq!(pool.reserved, 0);
        let policy = client(&s).get_policy(&policy_id);
        assert_eq!(policy.status, PolicyStatus::Released);
        let res = client(&s).try_claim(&policy_id, &policy.eligible_from);
        assert_eq!(res, Err(Ok(Error::AlreadyPaid)));
    }

    #[test]
    fn test_claim_after_deadline_is_closed() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, BELOW);
        set_time(&s, policy.claim_deadline + 1);
        let res = client(&s).try_claim(&policy_id, &w);
        assert_eq!(res, Err(Ok(Error::ClaimClosed)));
    }

    #[test]
    fn test_xlm_demo_buys_below_floor_and_enforces_all_payout_rules() {
        let s = setup();
        let xlm_asset = xlm_asset();
        let xlm_price = 11_100_000_000_000i128; // $0.111, far below the $0.50 demo floor
        let xlm_above = 60_000_000_000_000i128; // $0.60, above the demo floor

        // Demo markets still reject stale prices and short pools.
        set_last(&s, xlm_asset.clone(), BUY_AT - MAX_PRICE_AGE - 1, xlm_price);
        let res = client(&s).try_buy(&s.buyer, &s.xlm, &(100 * UNIT));
        assert_eq!(res, Err(Ok(Error::StalePrice)));

        set_last(&s, xlm_asset.clone(), BUY_AT, xlm_price);
        let res = client(&s).try_buy(&s.buyer, &s.xlm, &(1_001 * UNIT));
        assert_eq!(res, Err(Ok(Error::PoolShort)));

        // Demo buy succeeds while lastprice < floor; real markets still reject.
        let policy_id = client(&s).buy(&s.buyer, &s.xlm, &(100 * UNIT));
        let policy = client(&s).get_policy(&policy_id);
        assert_eq!(policy.eligible_from, T0 + 300); // next tick after T0+37
        let w = policy.eligible_from;

        // Rules 1-3: alignment, eligible_from, and last tick in the past.
        set_time(&s, w + WINDOW_SPAN + 1);
        assert_eq!(
            client(&s).try_claim(&policy_id, &(w + 1)),
            Err(Ok(Error::NotAligned))
        );
        assert_eq!(
            client(&s).try_claim(&policy_id, &(w - TICK)),
            Err(Ok(Error::TooEarly))
        );
        set_time(&s, w + WINDOW_SPAN);
        assert_eq!(
            client(&s).try_claim(&policy_id, &w),
            Err(Ok(Error::WindowNotFinished))
        );
        set_time(&s, w + WINDOW_SPAN + 1);

        // Rule 5: seven readings are not enough.
        fill_ticks(&s, xlm_asset.clone(), w, 7, xlm_price);
        assert_eq!(
            client(&s).try_claim(&policy_id, &w),
            Err(Ok(Error::NotEnoughReadings))
        );

        // Rule 6: eight found, but one is above the floor.
        oracle(&s).set_price(&xlm_asset, &(w + 7 * TICK), &xlm_above);
        assert_eq!(
            client(&s).try_claim(&policy_id, &w),
            Err(Ok(Error::PriceHeld))
        );

        // Exactly eight found, all below floor, two missing: pays full cover.
        oracle(&s).set_price(&xlm_asset, &(w + 7 * TICK), &xlm_price);
        let preview = client(&s).preview_claim(&policy_id, &w);
        assert_eq!(preview.found, 8);
        assert_eq!(preview.missing, 2);

        let token = TokenClient::new(&s.env, &s.token);
        let before = token.balance(&s.buyer);
        let paid = client(&s).claim(&policy_id, &w);
        assert_eq!(paid, 100 * UNIT);
        assert_eq!(token.balance(&s.buyer), before + 100 * UNIT);

        // Rule 7: a second claim is rejected.
        assert_eq!(
            client(&s).try_claim(&policy_id, &w),
            Err(Ok(Error::AlreadyPaid))
        );

        // Rule 4: the six-hour claim deadline also applies to the demo market.
        let t2 = s.env.ledger().timestamp();
        set_last(&s, xlm_asset.clone(), t2, xlm_price);
        let policy2 = client(&s).buy(&s.buyer, &s.xlm, &(100 * UNIT));
        let p2 = client(&s).get_policy(&policy2);
        fill_ticks(&s, xlm_asset.clone(), p2.eligible_from, 10, xlm_price);
        set_time(&s, p2.claim_deadline + 1);
        assert_eq!(
            client(&s).try_claim(&policy2, &p2.eligible_from),
            Err(Ok(Error::ClaimClosed))
        );
    }

    #[test]
    fn test_deposit_and_withdraw_require_underwriter_auth() {
        let env = Env::default();
        env.ledger().set_timestamp(BUY_AT);
        let admin = Address::generate(&env);
        let buyer = Address::generate(&env);
        let token_admin_addr = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(token_admin_addr);
        let token = sac.address();
        env.mock_all_auths();
        let token_admin = StellarAssetClient::new(&env, &token);
        token_admin.mint(&admin, &(1_000 * UNIT));
        let oracle_id = env.register(StubOracle, ());
        let contract = env.register(Kleep, (&admin, &token, &oracle_id));
        let client = KleepClient::new(&env, &contract);
        let market = client.create_market(
            &Asset::Other(symbol_short!("USDT")),
            &FLOOR,
            &100u32,
            &DAY,
            &(7u64 * 24 * 60 * 60),
            &false,
        );
        // Clear mocked auths: admin auth is required for deposit.
        env.mock_auths(&[]);
        assert!(client.try_deposit(&market, &UNIT).is_err());
        env.mock_all_auths();
        client.deposit(&market, &UNIT);
        assert_eq!(client.get_pool(&market).free, UNIT);
        let _ = buyer;
    }

    #[test]
    fn test_view_helpers_and_market_fixed_terms() {
        let s = setup();
        let m = client(&s).get_market(&s.usdc);
        assert_eq!(m.id, s.usdc);
        assert_eq!(m.asset, usdc_asset());
        assert_eq!(m.floor, FLOOR);
        assert_eq!(m.fee_bps, 100);
        assert_eq!(m.waiting_time, DAY);
        assert_eq!(m.cover_length, 7 * 24 * 60 * 60);
        assert!(!m.is_demo);
        let x = client(&s).get_market(&s.xlm);
        assert!(x.is_demo);
        assert_eq!(x.waiting_time, 0);
        assert_eq!(client(&s).get_market_count(), 2);
        assert_eq!(client(&s).get_policy_count(), 0);
        let _ = &s.admin;
    }

    #[test]
    fn test_11_buy_with_one_recent_reading_below_995_is_rejected() {
        let s = setup();
        seed_healthy_real(&s);
        // Ten healthy ticks, but one of the last ten printed $0.994.
        oracle(&s).set_price(&usdc_asset(), &(BUY_AT - 4 * TICK), &SHAKY);
        let res = client(&s).try_buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(res, Err(Ok(Error::PriceShaky)));

        // Exactly $0.995 is not below $0.995 and is accepted.
        oracle(&s).set_price(
            &usdc_asset(),
            &(BUY_AT - 4 * TICK),
            &MIN_SHAKY_PRICE,
        );
        let policy_id = client(&s).buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(policy_id, 1);
    }

    #[test]
    fn test_12_claim_using_first_24_hours_is_rejected() {
        let s = setup();
        let policy_id = buy_ready(&s);
        let policy = client(&s).get_policy(&policy_id);
        assert_eq!(policy.eligible_from, first_tick_at_or_after(BUY_AT + DAY));

        // Last complete window whose ticks all fall in the first 24 hours.
        let early = policy.eligible_from - TICK - WINDOW_SPAN;
        assert!(early >= T0);
        assert!(early + WINDOW_SPAN <= BUY_AT + DAY);
        fill_ticks(&s, usdc_asset(), early, 10, BELOW);
        set_time(&s, early + WINDOW_SPAN + 1);
        let res = client(&s).try_claim(&policy_id, &early);
        assert_eq!(res, Err(Ok(Error::TooEarly)));

        // The first window at eligible_from (after 24 hours) pays.
        let w = policy.eligible_from;
        fill_ticks(&s, usdc_asset(), w, 10, BELOW);
        set_time(&s, w + WINDOW_SPAN + 1);
        let token = TokenClient::new(&s.env, &s.token);
        let before = token.balance(&s.buyer);
        let paid = client(&s).claim(&policy_id, &w);
        assert_eq!(paid, 100 * UNIT);
        assert_eq!(token.balance(&s.buyer), before + 100 * UNIT);
    }

    #[test]
    fn test_13_buy_with_only_7_recent_readings_is_rejected() {
        let s = setup();
        seed_recent(&s, usdc_asset(), BUY_AT, 7, HEALTHY);
        set_last(&s, usdc_asset(), BUY_AT, HEALTHY);
        let res = client(&s).try_buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(res, Err(Ok(Error::PriceShaky)));

        // An eighth recent reading is enough.
        oracle(&s).set_price(&usdc_asset(), &(BUY_AT - 7 * TICK), &HEALTHY);
        let policy_id = client(&s).buy(&s.buyer, &s.usdc, &(100 * UNIT));
        assert_eq!(policy_id, 1);
    }
}
