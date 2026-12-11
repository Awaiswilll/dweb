/**
 * P0 crypto-agility primitives for dweb-bazaar.
 * - Algorithm-agile envelopes (sig_alg/hash_alg/kem_alg/key_id/version)
 * - Canonical JSON hashing
 * - ed25519 verification hook (Node crypto)
 * - Hybrid/PQ signature slots (ML-DSA/SLH-DSA) for CAET-QC
 */
const crypto = require("crypto");

const SUPPORTED_SIG_ALGS = new Set(["ed25519", "ml-dsa-65", "slh-dsa-sha2-128s", "hybrid-ed25519+ml-dsa-65"]);
const SUPPORTED_HASH_ALGS = new Set(["sha256", "sha512", "sha3-256"]);

function canonicalize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
  const keys = Object.keys(value).sort();
  return "{" + keys.map(k => JSON.stringify(k) + ":" + canonicalize(value[k])).join(",") + "}";
}

function hashPayload(payload, hashAlg = "sha256") {
  if (!SUPPORTED_HASH_ALGS.has(hashAlg)) throw new Error(`Unsupported hash_alg: ${hashAlg}`);
  const nodeAlg = hashAlg === "sha3-256" ? "sha3-256" : hashAlg;
  return hashAlg + ":" + crypto.createHash(nodeAlg).update(canonicalize(payload)).digest("hex");
}

function makeEnvelope({ type, payload, keyId = null, sigAlg = "ed25519", hashAlg = "sha256", signatures = [], prevHash = null }) {
  const createdAt = new Date().toISOString();
  const base = { schema_version: "0.3", type, created_at: createdAt, key_id: keyId, sig_alg: sigAlg, hash_alg: hashAlg, prev_hash: prevHash, payload };
  const payload_hash = hashPayload(base.payload, hashAlg);
  return { ...base, payload_hash, nonce: crypto.randomBytes(12).toString("hex"), signatures };
}

function verifyEd25519(payloadHash, signatureB64, publicKeyPemOrDerB64) {
  try {
    const key = crypto.createPublicKey({ key: Buffer.from(publicKeyPemOrDerB64, "base64"), format: "der", type: "spki" });
    return crypto.verify(null, Buffer.from(payloadHash), key, Buffer.from(signatureB64, "base64"));
  } catch {
    return false;
  }
}

function verifyEnvelopeSignatures(envelope, publicKeysById = {}) {
  // P0 hook: verify ed25519 signatures when present; PQ signatures are recorded as "unverified-pq-provider-required".
  const results = [];
  for (const sig of (envelope.signatures || [])) {
    if (!SUPPORTED_SIG_ALGS.has(sig.alg)) {
      results.push({ alg: sig.alg, key_id: sig.key_id || null, ok: false, reason: "unsupported_alg" });
      continue;
    }
    if (sig.alg === "ed25519") {
      const pub = sig.public_key || publicKeysById[sig.key_id];
      if (!pub || !sig.sig) { results.push({ alg: sig.alg, key_id: sig.key_id || null, ok: false, reason: "missing_key_or_sig" }); continue; }
      const ok = verifyEd25519(envelope.payload_hash, sig.sig, pub);
      results.push({ alg: sig.alg, key_id: sig.key_id || null, ok, reason: ok ? "verified" : "invalid_signature" });
      continue;
    }
    // PQ/hybrid slots: structure accepted, verification requires configured PQ provider.
    results.push({ alg: sig.alg, key_id: sig.key_id || null, ok: false, reason: "pq_provider_not_configured" });
  }
  return { ok: results.length > 0 && results.every(r => r.ok), results };
}

module.exports = { SUPPORTED_SIG_ALGS, SUPPORTED_HASH_ALGS, canonicalize, hashPayload, makeEnvelope, verifyEnvelopeSignatures };
