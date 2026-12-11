# dweb-Bazaar: A Crypto-Agile, Privacy-Preserving Peer-to-Peer Commerce Protocol with Post-Quantum Migration Support

**Concept paper — revised research draft v0.3**  
**Author:** Muhammad Awais Javed  
**Project:** [Awaiswilll/dweb](https://github.com/Awaiswilll/dweb), branch dweb-bazaar  
**Revision:** 11 December 2026

**Status convention:** Implemented = present in the inspected repository; Designed = specified but not implemented; Proposed = research direction requiring validation. This paper does not claim that the marketplace, escrow, Tor enforcement, or post-quantum functions are production-ready.

## Abstract

This paper proposes dweb-Bazaar, a peer-to-peer commerce module for lawful digital goods and services, built on dweb's self-hosting and peer-networking project. Its intended contribution is a privacy-conscious, non-custodial commerce protocol with verifiable listing and order records, an escrow integration boundary, and a deliberate path for cryptographic migration.

The inspected repository contains an early API scaffold, in-memory listing/order state, an escrow transition helper, and a Monero RPC adapter stub. Signature verification, durable marketplace storage, authenticated order authorization, real Monero settlement, escrow execution, and marketplace-specific Tor egress enforcement remain unimplemented.

The main research proposal is the **Quantum-Resilient Commerce Envelope (QRCE)**: a versioned, canonical, cryptographically agile envelope for listings, orders, delivery receipts, disputes, and migration evidence. QRCE is intended to support classical-to-post-quantum transition without asserting that it makes underlying payment networks quantum-safe. Candidate standardized primitives include ML-KEM (FIPS 203), ML-DSA (FIPS 204), and SLH-DSA (FIPS 205), subject to implementation review and protocol-level selection. Hybrid constructions must use reviewed standards or established protocol profiles; the project will not invent its own KEM combiner or cryptographic primitive.

## 1. Scope, principles, and research questions

The intended scope is lawful digital goods and services exchanged between peers: knowledge packs, AI-agent services, hosted .dweb sites, compute, files, and software licenses. Physical-goods logistics are outside the initial scope. Prohibited and illicit categories are out of scope by design; local policy, reporting, abuse response, and applicable law remain necessary because privacy technology alone cannot prevent misuse.

Design principles:
- **Non-custodial by design:** coordinate workflows, not users' spend keys or pooled customer funds.
- **Privacy by minimization:** avoid publishing personal data, wallet secrets, delivery details, or unnecessary linkable metadata.
- **Verifiability:** bind listings, orders, and state changes to canonical content and authenticated actors.
- **Crypto-agility without downgrade:** algorithm identifiers are explicit, but only allowlisted, reviewed profiles may be negotiated.
- **Honest assurance:** a daemon being available, a signature field being present, or a state label changing is not proof that a security control works.
- **Layer separation:** marketplace identity, delivery encryption, transport, and cryptocurrency settlement are distinct security domains.

Research questions:
1. Can a peer-to-peer marketplace maintain verifiable listing and order histories without a central custodian?
2. Can marketplace-specific Tor routing be enforced and empirically tested against direct-network leakage?
3. Can a versioned commerce envelope support cryptographic migration while resisting downgrade, replay, key-substitution, and rollback attacks?
4. What are the performance, bandwidth, storage, and usability costs of post-quantum signatures and hybrid key establishment in commerce workflows?
5. How can payment-rail changes be isolated from marketplace order semantics and evidence records?

## 2. Current repository status and evidence boundary

The inspected dweb-bazaar branch is an early scaffold. The status below reflects code inspection, not the intended roadmap.

| Area | Repository evidence | Status / consequence |
|---|---|---|
| Bazaar API | Listing/order routes; state held in in-memory Maps | Scaffold; restart loses state. |
| Listing authenticity | API accepts a signature field but does not verify it | Not implemented; a supplied signature is not authentication. |
| Order authorization | Transition route checks allowed state names, not buyer/seller/arbiter authorization | Not secure for real orders; legal transition is not authorization. |
| Escrow helper | Transition graph helper only | Partial scaffold; no multisig creation, signing, chain observation, or funds movement. |
| Monero RPC | Adapter returns a stub response | Not implemented; no wallet RPC call or proxy enforcement. |
| Tor integration | General server can start/stop Tor and check a local listener | Does not prove Bazaar traffic traverses Tor. |
| Persistence | Bazaar state is in memory | Durable transactional storage and recovery are absent. |
| Route architecture | Express router and custom-router adapter coexist | Consolidation needed to avoid divergent behavior/stores. |
| QRCE/PQ | No QRCE or PQ implementation in inspected scaffold | Research proposal only; no PQ guarantee exists. |

Existing dweb peer discovery, relay, file-sharing, domain, and optional Tor-related functions are not automatically equivalent to marketplace isolation or end-to-end privacy. The marketplace needs its own explicit policy boundary and tests.

## 3. Proposed architecture

The proposed layers are:
1. Identity and authorization: peer identities and a key registry; key ownership must be proven by signatures, not caller-supplied identity strings.
2. Commerce protocol: canonical listing, order, receipt, dispute, and migration objects.
3. Evidence and storage: durable transactional state plus append-only, hash-linked event records; encrypted private evidence.
4. Delivery: recipient-specific encryption for digital goods; content hashes for integrity.
5. Transport: marketplace-scoped Tor/SOCKS policy with fail-closed behavior in Tor-only mode.
6. Settlement adapter: payment-rail interface, initially targeting Monero only after wallet RPC and multisig behavior are verified on stagenet.
7. Optional public attestations: hash-only anchors may be evaluated; no personal data, wallet secrets, buyer addresses, or delivery details on-chain.

### Transport policy

Tor mode is a **target requirement**, not a current guarantee. Tor carries TCP; UDP-based QUIC and WebRTC/STUN must not silently bypass a Tor-only marketplace policy. Route all marketplace outbound connections through a configured SOCKS-capable transport, disable direct fallback, fail closed when the proxy is unavailable, and test actual egress using packet capture and controlled endpoints. A local TCP listener check is only a health check, not a leak test.

Direct mode, if retained, must be visibly labelled as exposing network metadata to peers and must not be described as anonymous. Tor does not defeat endpoint compromise, traffic correlation by a sufficiently capable observer, malicious counterparties, or all metadata inference.

### Order lifecycle and settlement boundary

The intended lifecycle is listing publication; buyer order request; seller acceptance; payment/escrow setup; funding observation; encrypted delivery; buyer acceptance or dispute; release/refund outcome; receipt and optional review. Each event must be authenticated by the role authorized to cause it. A transition is valid only if it is legal and the required cryptographic authorization and settlement evidence are valid.

The 2-of-3 Monero multisig proposal (buyer, seller, mutually selected arbiter) remains a **candidate settlement design**, not an implemented MVP feature. Wallet RPC operations, multisig coordination, failure recovery, arbiter collusion, and timeout semantics must be validated on stagenet before any mainnet claim. An application-level timeout must not be described as an on-chain timelock unless the underlying protocol enforces one.

## 4. Research proposal: Quantum-Resilient Commerce Envelope (QRCE)

QRCE is a proposed, versioned envelope format for marketplace objects. Its research contribution is the integration of canonical object encoding, explicit cryptographic policy, verifiable event history, recipient encryption metadata, and migration evidence in one interoperable commerce record. It is not a new cryptographic algorithm, a new coin, or a claim of quantum-proof settlement.

A QRCE object should contain:
- protocol version and object type (listing, order, receipt, dispute, migration record);
- object ID, creation time, issuer key identifier, and policy identifier;
- canonical content bytes or a content digest and encoding identifier;
- recipient/key references where encryption is required;
- an explicit allowlisted signature profile and signature records;
- optional key-establishment and AEAD metadata for encrypted payloads;
- event sequence number and previous-event digest for order-history linkage;
- migration and revocation references where applicable.

Sensitive fields should be encrypted or omitted from public discovery metadata. The exact serialization (for example, deterministic CBOR or a rigorously specified canonical JSON profile) must be selected before implementation. Signers and verifiers must derive identical bytes.

The first phase should define versioned interfaces and test vectors without shipping PQ cryptography. A later prototype may evaluate NIST-standardized ML-DSA for signatures and ML-KEM for key establishment; SLH-DSA may be evaluated as a different signature-family option. Parameter selection must follow the threat model, target platforms, implementation maturity, and current NIST guidance.

During migration, a hybrid policy may require both a classical and a PQ signature to verify the same canonical object. It must not accept either signature as an automatic fallback if policy requires both. For encrypted delivery, use a standardized hybrid key-establishment protocol with a reviewed combiner and a KDF with domain separation; QRCE itself must not define a novel combiner. Derive an AEAD key from the established secret and use an established AEAD construction.

### Migration passport and event evidence

A **migration passport** is a signed record binding an old key identifier, new key identifier, algorithm profile, activation time, scope, and predecessor record. During a planned migration, both old and new keys can sign the binding. If the old key is suspected compromised, an old-key signature alone is insufficient; recovery must rely on pre-established recovery credentials, trusted attestations, or a governance process defined before compromise.

Order events can form a hash-linked sequence: each event commits to the previous event digest and is signed by the actor authorized for that event. This detects local tampering but does not by itself prevent a node from presenting different histories to different peers (equivocation). Optional Merkle commitments and independent witnesses may be evaluated for stronger consistency, with careful analysis of metadata leakage.

### QRCE threat model

| Threat | Required control / test |
|---|---|
| Downgrade | Signed policy version, allowlist, minimum profile, reject downgrade attempts. |
| Replay | Unique IDs, sequence numbers, freshness rules, idempotency and replay tests. |
| Canonicalization ambiguity | Deterministic encoding, cross-implementation vectors, parser fuzzing. |
| Key substitution | Authenticated key registry, key-binding proofs, explicit rotation/revocation. |
| Rollback | Monotonic policy epochs and migration-chain validation. |
| Implementation flaw | Maintained vetted libraries, dependency pinning, test vectors, independent review. |
| Metadata leakage | Minimize public fields; encrypt sensitive content and recipient metadata where feasible. |
| Equivocation | Optional witness/consistency proofs; hash chaining alone is not sufficient. |

## 5. Post-quantum boundaries and external dependencies

NIST has published FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), and FIPS 205 (SLH-DSA). These are candidate standardized building blocks for future prototypes, not proof that dweb-Bazaar currently uses them. Track errata, implementation guidance, and transition guidance as standards evolve.

A future cryptographically relevant quantum computer would threaten important public-key systems based on factoring and discrete logarithms. Grover-style search changes the security margin of symmetric and hash primitives differently; it does not mean AES-256 is simply broken. Avoid assigning a single quantum-risk score without stating the adversary, time horizon, public-key exposure, and protocol assumptions.

**Monero boundary:** QRCE cannot make Monero transaction authorization, privacy proofs, or multisig quantum-resistant. A Monero Research Lab issue opened on 5 December 2026 sketches a possible fully post-quantum direction, but it is a research discussion, not an implemented protocol upgrade or deployment commitment. dweb-Bazaar should isolate wallet integration behind a payment-rail adapter and follow upstream protocol and wallet changes.

**Tor boundary:** Tor's own circuit and onion-service handshakes are outside this application's control. Tor Proposal 355 is explicitly informational and explores options for post-quantum circuit extension; it is not a deployed end-to-end PQ guarantee. dweb-Bazaar must not advertise the entire Tor path as post-quantum secure.

**EVM boundary:** EIP-712 provides typed structured-data signing; it does not make secp256k1 wallet signatures post-quantum. Keep any EVM rail optional and separate from the primary privacy story.

## 6. Threat model and misuse considerations

| Asset / threat | Proposed control | Residual risk |
|---|---|---|
| Wallet seeds and spend authority | No server-side spend-key custody; local wallet boundary; authenticated RPC | Endpoint malware and user error |
| Listing/order integrity | Canonical content, verified signatures, authorized state transitions | Compromised signing key |
| IP/network metadata | Marketplace-specific Tor policy, fail-closed egress, leak tests | Traffic correlation, endpoint leaks, misconfiguration |
| Non-delivery/disputes | Escrow adapter, signed evidence, explicit arbiter policy | Arbiter collusion, wallet UX and protocol limitations |
| Sybil reviews | Proof-backed review eligibility, rate limits, local reputation | Wash trading and identity churn |
| Spam/flooding | Request limits, size caps, justified proof-of-work, local blocklists | Resource-rich adversaries |
| Abuse of lawful-use scope | Local category policies, reporting/abuse workflows, clear prohibited-use policy | Technical controls cannot eliminate misuse |
| QRCE downgrade/replay | Policy epochs, signatures, event sequencing and negative tests | Implementation defects and compromised keys |

No global operator does not mean no responsibility. Document prohibited use, node-level policy controls, abuse reporting, retention boundaries, and legal/ethics review appropriate to deployment jurisdictions.

## 7. Implementation roadmap

| Phase | Deliverable | Exit criteria |
|---|---|---|
| P0 — secure scaffold | Consolidate API/router; durable transactional store; validation; authentication/authorization | Restart recovery; unauthorized transitions rejected; integration tests pass |
| P1 — verifiable commerce | Canonical objects; real signature verification; key registry; signed event log | Tamper, replay, wrong-key and invalid-transition tests pass |
| P2 — Tor enforcement | Marketplace-scoped SOCKS transport; no direct fallback in Tor-only mode | Packet capture shows no marketplace clearnet/UDP leakage under tested scenarios |
| P3 — payment rail | Authenticated local Monero RPC, watch-only mode, confirmation tracking | Stagenet integration tests; watch-only mode has no spend authority |
| P4 — escrow validation | 2-of-3 multisig workflow, recovery and dispute states | Stagenet success/failure matrix and documented limitations |
| P5 — QRCE v0 | Canonical envelope, policy registry, migration passport, hash-linked evidence | Cross-implementation vectors; parser fuzzing; downgrade/replay tests |
| P6 — PQ prototype | ML-KEM/ML-DSA or SLH-DSA experiments using vetted implementations | Performance/size results; independent review; no production claim until approved |
| P7 — independent evaluation | Multi-node testbed, privacy and adversarial evaluation | Reproducible benchmark report and security review |

## 8. Evaluation methodology

Use isolated local/containerized nodes and Monero stagenet, not mainnet funds. Evaluate signature creation/verification latency and message-size overhead; hybrid key-establishment latency, ciphertext/key sizes, and delivery throughput; Tor-only egress under normal, failure, restart, DNS, IPv4/IPv6, and UDP test cases; persistence and crash recovery; unauthorized transition, replay, tampering, downgrade, key rotation and revocation; QRCE parser fuzzing and cross-implementation deterministic-encoding vectors; escrow setup and dispute recovery on stagenet; and metadata exposure/equivocation under malicious-node scenarios.

Report baselines, environment, software versions, sample sizes, confidence intervals where applicable, and negative results. Do not claim performance or privacy improvements before measurement.

## 9. Limitations and conclusion

QRCE requires protocol review, formal analysis, and interoperability work. Crypto-agility can create downgrade risk unless policies are authenticated and monotonic. Hybrid cryptography increases message size, code complexity, and operational burden. PQ signatures do not solve cryptocurrency settlement cryptography or wallet migration. Tor cannot protect compromised endpoints or defeat all traffic correlation. A hash-linked event log does not automatically prevent equivocation. Non-custodial multisig does not eliminate arbiter trust, collusion, or usability problems. Local policy and technical friction reduce some abuse but do not guarantee lawful use.

dweb-Bazaar should be positioned as a **post-quantum migration-ready decentralized commerce protocol**, not a quantum-proof marketplace. Its defensible contribution is a crypto-agile commerce layer with verifiable objects, carefully scoped privacy controls, an isolated settlement interface, and a researchable migration mechanism. QRCE is the proposed differentiator. The immediate engineering priority is to make the existing scaffold truthful, durable, authenticated, and testable before real users or funds are involved.

## References

1. NIST, [FIPS 203: ML-KEM](https://csrc.nist.gov/pubs/fips/203/final), 2024.
2. NIST, [FIPS 204: ML-DSA](https://csrc.nist.gov/pubs/fips/204/final), 2024.
3. NIST, [FIPS 205: SLH-DSA](https://csrc.nist.gov/pubs/fips/205/final), 2024.
4. NIST, [IR 8547: Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), October 2026.
5. Tor Project, [Proposal 355: Revisiting post-quantum circuit-extension handshakes](https://spec.torproject.org/proposals/355-revisiting-pq.html), informational proposal, 2025.
6. Monero Research Lab, [Issue #167: Fully post-quantum Monero](https://github.com/monero-project/research-lab/issues/167), opened 5 December 2026; research discussion, not an implemented upgrade.
7. Ethereum, [EIP-712](https://eips.ethereum.org/EIPS/eip-712), 2017.
8. dweb project repository, [Awaiswilll/dweb](https://github.com/Awaiswilll/dweb), branch dweb-bazaar, inspected 11 December 2026.
