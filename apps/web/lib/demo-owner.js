// Throwaway owner keys for XLM demo payout policies.
//
// The master secret lives only in environment variables (GitHub Actions and
// the Vercel server runtime). It is never committed and never sent to a
// browser. Each demo policy's owner key is derived from the master and the
// policy id, so the keeper and the server agree on the key without storing a
// key registry. A browser receives one derived throwaway key at a time, only
// for a ripe demo policy it is about to claim.
//
// These keys are testnet-only play money accounts. They are never the admin,
// underwriter, keeper or KUSD issuer key.

import { createHmac } from "node:crypto";
import { Keypair } from "@stellar/stellar-sdk";

const CONTEXT = "kleep-demo-owner-v1";
const HEX_64 = /^[0-9a-fA-F]{64}$/;

function masterSecret() {
  const raw = process.env.DEMO_KEY_MASTER;
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  return HEX_64.test(value) ? value : null;
}

export function demoOwnerKeysConfigured() {
  return masterSecret() !== null;
}

/**
 * Derive the throwaway owner keypair for a demo policy id.
 * Returns null when DEMO_KEY_MASTER is missing or malformed.
 */
export function deriveDemoOwnerKeypair(policyId) {
  const id = Number(policyId);
  if (!Number.isInteger(id) || id < 1) return null;
  const master = masterSecret();
  if (!master) return null;
  const seed = createHmac("sha256", Buffer.from(master, "hex"))
    .update(`${CONTEXT}:${id}`)
    .digest();
  return Keypair.fromRawEd25519Seed(seed);
}

export function deriveDemoOwnerAddress(policyId) {
  return deriveDemoOwnerKeypair(policyId)?.publicKey() ?? null;
}

/** True only when the policy owner is this policy's derived throwaway key. */
export function isDemoOwner(policyId, owner) {
  const expected = deriveDemoOwnerAddress(policyId);
  return Boolean(expected && owner && expected === owner);
}
