# QRCE — Quantum-Resilient Commerce Envelope (proposal)

**Status:** research proposal only. No QRCE implementation or post-quantum cryptography is present in the current dweb-Bazaar scaffold.

## 1. Objective

Define an interoperable, versioned envelope for marketplace objects (listing, order, delivery receipt, dispute, migration record). QRCE is a crypto-agility and evidence format, not a new cryptographic primitive, payment protocol, or quantum-proof guarantee.

## 2. Design requirements

- Deterministic canonical serialization; the encoding profile must be fixed and covered by cross-language test vectors.
- Explicit protocol version, object type, object ID, issuer key ID, policy ID, and content digest.
- Signatures bind the exact canonical bytes and include algorithm/profile and key identifiers.
- Only allowlisted profiles may be used; policies carry monotonic epochs and minimum acceptable security levels to prevent downgrade.
- Sensitive content and recipient metadata are encrypted or omitted from public discovery metadata.
- Event records bind sequence number and previous-event digest, and are authenticated by the role authorized for the event.
- Key rotation, revocation, recovery, and migration are first-class protocol records.
- No secrets, private spend keys, personal data, buyer addresses, or delivery payloads are published to public chains.

## 3. Conceptual object fields

| Field | Meaning |
|---|---|
| protocol_version | QRCE format version |
| object_type | listing, order, receipt, dispute, migration |
| object_id | unique object identifier |
| created_at | creation timestamp |
| issuer_key_id | authenticated signing-key reference |
| policy_id / policy_epoch | approved crypto policy and monotonic epoch |
| encoding_id | canonical serialization profile |
| content_digest | digest of canonical content bytes |
| recipient_key_refs | recipient key references, if encrypted |
| kem_profile | allowlisted key-establishment profile, if used |
| aead_profile | established AEAD profile for encrypted payload |
| signatures[] | algorithm ID, key ID, signature bytes |
| event_sequence | monotonic order-event sequence |
| previous_event_digest | previous event commitment |
| migration_ref | key migration/revocation record reference |

This table is conceptual. Field encoding, required/optional rules, canonicalization, size limits, and cryptographic domain separation must be specified before implementation.

## 4. Cryptographic profile

Initial work should implement interfaces and test vectors, not new cryptography. Candidate NIST standards for later experiments:

- ML-KEM, FIPS 203, for key encapsulation.
- ML-DSA, FIPS 204, for digital signatures.
- SLH-DSA, FIPS 205, as an alternative hash-based signature family.

A hybrid signature policy may require both a classical and a PQ signature over the same canonical object. If both are required, failure of either must reject the object; do not silently fall back. For hybrid key establishment, use a standardized reviewed profile and combiner, followed by a KDF with domain separation and an established AEAD. QRCE must not invent a KEM combiner.

## 5. Migration passport

A migration passport binds old and new key IDs, algorithm profile, activation time, scope, and predecessor record. Planned migration may be dual-signed by old and new keys. If the old key is suspected compromised, its signature alone cannot authorize recovery; recovery must use previously established credentials, trusted attestations, or an explicit governance process.

## 6. Threats and required tests

| Threat | Required defense/test |
|---|---|
| Downgrade | Authenticated policy, allowlist, minimum profile, negative tests |
| Replay | Unique IDs, freshness, sequence checks, idempotency |
| Canonicalization mismatch | Deterministic encoding, cross-implementation vectors, fuzzing |
| Key substitution | Authenticated key registry and key-binding proofs |
| Rollback | Monotonic policy epoch and migration-chain validation |
| Key compromise | Revocation, recovery and scoped rotation procedures |
| Event equivocation | Independent witnesses/consistency proofs; hash chaining alone is insufficient |
| Metadata leakage | Data minimization and encrypted private payloads |
| Library flaw | Maintained vetted libraries, dependency pinning, independent review |

## 7. Research evaluation

Measure signature size and verification latency; hybrid KEM handshake and ciphertext size; encryption throughput; canonicalization interoperability; parser fuzzing results; downgrade/replay resistance; key rotation/revocation recovery; and event-log consistency under malicious-node behavior. Report environment, versions, test vectors, and negative results.

## 8. Non-goals and limitations

QRCE does not make Monero, EVM, Tor, or any underlying settlement protocol post-quantum. It cannot protect compromised endpoints or eliminate traffic analysis. A hash-linked event log detects local tampering but does not by itself prevent equivocation. Hybrid cryptography adds bandwidth, implementation, and operational costs.
