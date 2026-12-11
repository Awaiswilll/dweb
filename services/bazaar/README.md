# dweb-Bazaar service (research scaffold)

dweb-Bazaar is being positioned as a **crypto-agile, privacy-preserving peer-to-peer commerce protocol with post-quantum migration support**. It is not a quantum-proof marketplace.

## Current implementation status

This directory is a scaffold, not a production marketplace.

- escrow-state-machine.js: validates a small allowed-transition graph only; it does not create Monero multisig wallets, authorize actors, observe chain state, or move funds.
- monero-rpc-adapter.js: stub; JSON-RPC calls, authentication, SOCKS routing, and confirmation tracking are not implemented.
- server/api-bazaar.cjs: API scaffold; listing/order Maps are in memory, signatures are not verified, and state transitions are not authenticated.
- Tor: the general dweb Tor controls and local listener probe do not prove that Bazaar egress uses Tor.

Do not use this scaffold with real funds or sensitive production orders.

## Planned service boundaries

- protocol/: canonical listing/order/receipt/dispute objects and authenticated event transitions.
- crypto/: allowlisted algorithm profiles, key registry, signature verification, KEM provider abstraction, key rotation and revocation.
- transport/: marketplace-scoped SOCKS routing, fail-closed Tor-only policy, egress leak tests.
- escrow/: payment-rail interface, Monero RPC adapter, escrow state machine and dispute evidence.
- storage/: durable transactional listing/order store and encrypted private evidence.

## Security requirements before a public pilot

1. Consolidate the Express and custom-router implementations behind one service layer.
2. Replace in-memory Maps with durable transactional storage and recovery tests.
3. Verify signatures over canonical bytes; never accept a caller-supplied signature as proof.
4. Authorize every order transition by role and cryptographic evidence, not merely by checking a state graph.
5. Enforce request validation, body limits, rate limits, authentication, and restrictive CORS appropriate to deployment.
6. Implement marketplace-only SOCKS routing with no direct fallback in Tor-only mode; test actual egress, DNS, IPv4/IPv6, and UDP leakage.
7. Implement and test wallet RPC against Monero stagenet before any mainnet integration; keep spend authority local.
8. Complete threat modelling, abuse controls, independent security review, and reproducible tests.

## Research direction: QRCE

The Quantum-Resilient Commerce Envelope (QRCE) is a proposed versioned format for signed commerce objects and migration evidence. It combines canonical encoding, explicit cryptographic policy, recipient encryption metadata, hash-linked order events, and a migration passport. See [QRCE-SPEC.md](./QRCE-SPEC.md).

Candidate standards for later experiments are NIST ML-KEM (FIPS 203), ML-DSA (FIPS 204), and SLH-DSA (FIPS 205). Use maintained, reviewed implementations and standardized hybrid profiles. Do not invent a key combiner or claim PQ security for Monero or Tor.

## Roadmap

P0 secure scaffold → P1 verifiable commerce → P2 Tor egress enforcement → P3 Monero wallet adapter → P4 stagenet escrow validation → P5 QRCE v0 → P6 PQ prototype → P7 independent evaluation.

The paper's claims and implementation status are tracked in [the revised concept paper](../../docs/dweb-bazaar-concept-paper.md).
