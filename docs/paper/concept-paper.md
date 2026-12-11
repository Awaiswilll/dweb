# dweb-bazaar: A Privacy-Preserving Peer-to-Peer Marketplace Module for dweb

*Concept paper (draft v0.2). Grounded in the existing `dweb` repo (`Awaiswilll/dweb`) and the initial Claude draft. Status labels are honest: **Implemented** = exists in dweb today, **Designed** = specified but not built, **Proposed** = to evaluate/prototype.*

## 1. Scope, ethics, and goals

**Scope.** Lawful digital goods and services exchanged between peers: knowledge packs, AI-agent services, hosted `.dweb` sites, compute, files, and software licenses. Physical-goods logistics and illicit categories are out of scope.

**Operator model.** Open-source, non-custodial software. No central market operator, no custody of funds, no global moderator. Each node applies its own listing/relay policy.

**Dual-use statement.** Privacy infrastructure can be misused. Section 8 analyses misuse and limits of technical controls.

**Goals / research questions**
- RQ1. Can a marketplace provide **escrow without a trusted custodian**?
- RQ2. Can buyer/seller metadata stay private over **Tor + Monero** while keeping spam/harassment manageable?
- RQ3. Can reputation resist Sybil attacks without real-world identity?
- RQ4. Can Web3 add verifiable integrity/identity without breaking Monero/Tor privacy?
- RQ5. Can the architecture remain crypto-agile as post-quantum migration pressure increases?

## 2. dweb primitives to reuse (do not reinvent)

| dweb primitive | Current dweb capability (Implemented) | dweb-bazaar use |
|---|---|---|
| Identity/peers | Peer IDs, peer registry, discovery (UDP multicast / file / relay-mediated signaling), persistent peers | Seller/buyer peer identity; arbiter identity; signed messages |
| `.dweb` domains | Register/resolve/publish `.dweb`, cross-peer resolution, proxy fetch | Shop/listing endpoint (`shopname.dweb`), human-readable discovery |
| Publish flow | One-click publish, tiered domains, auto domain assignment | Publish a shop/listing bundle as a dweb service/site |
| File share | Built-in file browser/transfer, P2P file transfer | Deliver digital goods, listing media, encrypted payloads |
| Tor toggle | Tor daemon detection/start/stop, SOCKS5 probe, auto p2p-anonymous | Tor mode for marketplace traffic and onion services |
| Relay | WebSocket+HTTP polling relay fallback, reconnection/backoff | Signaling/fallback transport; to be hardened (signed, rate-limited) |
| Service management | Start/stop services, logs, local ports | Run bazaar API, monero-wallet-rpc, optional node helpers as managed services |

## 3. System architecture

### 3.1 Layers and status

| Layer | Component | Status |
|---|---|---|
| Identity and storage | Passphrase-protected vault (Argon2id, AES-256-GCM), ed25519 identity, signed content-addressed packs, publish gate with PII scrubbing | Designed (vault/pack to implement in dweb-bazaar; dweb identity primitives reused) |
| Discovery | DHT/peer announce by topic (existing dweb), LAN discovery, `.dweb` shop resolution | Partial (dweb discovery exists; bazaar topic/listing index Designed) |
| Transport | **Tor mode:** TCP over onion services, all UDP/WebRTC/STUN disabled. **Direct mode:** existing WebRTC/relay transport (explicitly non-private) | Designed |
| Listings | Signed listing pack: title, description hash, price XMR, payment rail, delivery method, shop `.dweb`, seller onion/pubkey, escrow terms | Designed |
| Payments (Phase A) | Watch-wallet integration via `monero-wallet-rpc` (view-only default), fresh subaddress per order, confirmation tracking | Proposed (MVP priority) |
| Escrow (MVP, required) | 2-of-3 Monero multisig (buyer, seller, arbiter) with timeout/refund policy and dispute package | Proposed (MVP priority) |
| Web3 security layer | EIP-712 signed listings/orders/receipts, optional EVM identity, on-chain attestation/registry hash anchors (no funds, no PII) | Proposed (Phase A2) |
| Reputation | Local scores; reviews accepted only with payment/escrow proof; arbiter reputation | Designed |
| Clusters/relays | Existing dweb relay hardened; optional self-hosted relay list; cluster relay (Mother) | Partial/Designed |

### 3.2 Transport design (Tor-first)

Tor carries TCP only. QUIC/WebRTC use UDP and can leak identity if misused.

- **Tor mode (marketplace default):** all marketplace API/relay/signaling connections use SOCKS5; onion service for shop endpoint; WebRTC/STUN/UDP disabled; direct clearnet fallback off by default.
- **Direct mode:** faster, but IP visible to peers; explicitly labeled non-private.
- **Enforcement:** server-side policy (not only UI): when Tor mode is active, block P2P-visible/UDP paths; expose `/api/tor/status` and leak-test check.
- **Onion service:** dweb-bazaar can publish `shop.onion` (Tor hidden service) mapped to local bazaar service; `.dweb` record may carry onion endpoint.

### 3.3 Order protocol (escrow-capable)

1. **Publish.** Seller signs a listing pack (title, description/media hashes, price XMR, delivery method, `.dweb`/onion endpoint, escrow options, arbiter policy) and publishes via dweb.
2. **Discover.** Buyer resolves `.dweb` / topic index, verifies signature, checks local reputation.
3. **Order.** Buyer sends signed order request (order id, listing hash, buyer pubkey, delivery address/handle encrypted to seller).
4. **Escrow setup (required option).** Buyer/seller select arbiter; create 2-of-3 multisig wallet; exchange multisig info via signed messages. Escrow address is bound to order id.
5. **Invoice/fund.** Buyer funds escrow address (fresh subaddress/account context); seller sees confirmations via view/watch wallet.
6. **Deliver.** After required confirmations, seller delivers digital good encrypted to buyer key (via file share/P2P transfer).
7. **Release / dispute / timeout.** 
   - Happy path: buyer+seller co-sign release to seller.
   - Dispute: arbiter reviews signed evidence package and co-signs with winner.
   - Timeout: policy-defined refund path (see escrow limits).
8. **Receipt/review.** Buyer posts review containing payment/escrow proof reference (no raw secrets); reputation updated locally.

For small digital goods, allow **staged payments** (small deposit -> partial delivery -> remaining) with escrow optional per seller policy but available.

## 4. Escrow (MVP must-have) — options and recommendation

### 4.1 Options

| Method | Privacy | Non-custodial | Practicality (MVP) | Notes |
|---|---:|---:|---:|---|
| **2-of-3 Monero multisig (buyer/seller/arbiter)** | High (on-chain XMR, no smart-contract identity link) | Yes | Medium | Best fit for XMR privacy. Requires multisig coordination rounds (MMS/RPC). UX must be wizarded. |
| 2-of-2 multisig (buyer/seller) | High | Yes | Low-Medium | No third-party recovery; deadlock on dispute. Not sufficient alone. |
| Trusted custodian escrow service | Depends | **No** | High | Easy but violates core model; exit-scam risk. Reject. |
| "Hold" by platform | N/A | **No** | High | Impossible/non-custodial violation. Reject. |
| EVM smart-contract escrow (USDC/ETH) | Low (public chain) | Yes (contract) | High | Good for Web3 rail, but **not XMR escrow**. Can be optional alternate rail. |
| Atomic swap/HTLC (XMR<->BTC/EVM) | Medium/complex | Yes | Low (not MVP) | Research track; bridge/protocol complexity high. |
| Human arbiter + signed evidence, no on-chain lock | N/A | N/A | High | Not real escrow; dispute-only. Useful fallback, not "escrow". |

### 4.2 MVP recommendation (required escrow)

**Primary (XMR-native): 2-of-3 Monero multisig escrow** orchestrated by dweb-bazaar.
- Roles: **buyer (key 1), seller (key 2), arbiter (key 3)**. Any 2 signatures release.
- Funds path: buyer funds multisig address; release to seller (buyer+seller) or dispute (arbiter+winner).
- Coordinator: dweb-bazaar escrow wizard drives `monero-wallet-rpc` multisig steps and stores only public multisig info + signed state machine.

**MVP implementation method**
1. **Escrow wizard service** in dweb-bazaar (`server/escrow/monero-multisig.cjs`): creates order escrow state machine (`DRAFT -> MULTISIG_SETUP -> FUNDED -> DELIVERED -> RELEASED/DISPUTED/REFUNDED`).
2. **Monero wallet RPC adapter**: uses `monero-wallet-rpc` (managed sidecar) for `prepare_multisig`, `make_multisig`, `exchange_multisig_keys`, `export_multisig_info`, `import_multisig_info`, `sign_multisig`, `submit_multisig`.
3. **Arbiter registry**: signed arbiter profiles (`.dweb` identity, onion endpoint, fee, terms, pubkey) listed locally/community-subscribed; no central authority.
4. **Dispute package**: signed order, listing hash, delivery hash/proof, message transcript hash, timestamps; encrypted to arbiter.
5. **Fallback for small-value orders:** staged release (no full multisig) with explicit risk warning.

**MVP honest limits (must show in UI/paper)**
- Monero multisig is interactive and can be UX-fragile; wizard and retries required.
- Timeout/refund semantics are policy + co-signing based, not Bitcoin-style script timelock.
- Arbiter collusion possible (mitigate by arbiter reputation, random/choice, fee disclosure).
- Use stagenet for testing; mainnet only after test matrix passes.

### 4.3 Optional Web3 escrow rail (non-XMR)

For users who choose public-chain payments: simple EVM escrow contract (buyer/seller/arbiter, timeout) for USDC/ETH on low-cost L2. This is an **alternate rail**, not XMR escrow, and is labeled lower-privacy.

## 5. Wallet integration (Phase A, MVP) — security rules

### 5.1 Phase A design

- **No embedded seed custody by default.** Integrate external/local `monero-wallet-rpc`.
- Modes:
  1. **View-only watch wallet (default):** seller provides primary address + private view key (or watch-only wallet) to detect incoming payments/subaddresses.
  2. **Local monero-wallet-rpc (recommended):** dweb manages RPC process; wallet files encrypted; user unlocks with passphrase.
  3. **External wallet/RPC:** user points to Feather/Monero GUI RPC or own node.
- Per-order fresh subaddress (`create_address`) and order binding.
- Confirmation policy: configurable (e.g., 1 conf low-value, 10 conf higher value).

### 5.2 Security rules

- Never store seed/private spend key plaintext; vault encryption (Argon2id + AES-256-GCM).
- View-only default for seller payment detection; spend requires explicit unlock.
- RPC bound to localhost only; auth required; random per-session token.
- No remote node by default in Tor mode; prefer local node or trusted onion remote node. If clearnet remote node selected, show warning (IP/activity metadata leak).
- Backup/restore flow: seed shown once, offline backup confirmation required.
- Auto-lock wallet vault on timeout/app lock.
- Stagenet/testnet toggle for development.
- All payment state changes signed/audited locally.

### 5.3 Practical notes

- Full Monero node is heavy; offer `remote-node (warn) / local-node (advanced) / pruned-node` options.
- `monero-wallet-rpc` version must be pinned and verified.
- In Tor mode, wallet RPC traffic to remote node must go through SOCKS.
- Do not mix identities: separate shop identity/wallet context optional.

## 6. Tor / relay hardening and Web3 security layer

### 6.1 Tor and relay hardening (recommended)

- Force marketplace traffic through SOCKS5 in Tor mode; deny UDP/WebRTC/STUN.
- Onion service for shop/bazaar endpoint.
- Signed relay messages (ed25519), peer auth, nonce/timestamp anti-replay.
- Rate limits / hashcash for listings/orders/messages.
- Relay metadata minimization (no plaintext listing payloads in relay logs).
- Self-hosted relay allowlist; no single trusted relay.
- Connection mode indicator in UI: `Tor-only / Direct / Mixed (unsafe)`.

### 6.2 Web3 for improved security (recommended, integrity-focused)

Web3 is used for **integrity, identity, and attestations** — not for privacy.

- **EIP-712 signatures:** listings, orders, receipts, dispute decisions can be signed by EVM keys (optional alongside ed25519).
- **Identity anchor:** publish hash of shop profile/listing catalog to low-cost L2 (or checksum registry) as tamper-evident anchor; no PII.
- **Attestations:** payment receipt / delivery receipt hashes anchored on-chain (optional).
- **EVM escrow rail (optional):** smart-contract escrow for stablecoin/ETH buyers (public, auditable). Clearly labeled non-private.
- **Do not do:** do not put XMR secrets, buyer addresses, delivery details, or PII on-chain; do not bridge XMR for "escrow".

## 7. Quantum-decryption relevance and crypto-agility roadmap

### 7.1 Context (honest framing)

Rising concern about future cryptographically relevant quantum computers (CRQCs) affects confidence in public-key cryptography used across crypto markets. However, "quantum decryption" is not a present-day capability at scale: current quantum machines are not known to break RSA/ECDSA/Ed25519 in production. Market bearishness has multiple drivers (macro, liquidity, regulation, leverage, confidence). Quantum risk should be treated as a **credible medium/long-term engineering and migration risk**, not as proof of active mass decryption.

**What a CRQC would threaten (Shor's algorithm):** RSA, finite-field Diffie-Hellman, ECDSA/secp256k1 (Bitcoin/EVM), Ed25519 (Monero/identity layers), and other discrete-log/factoring-based public-key schemes. This impacts signatures, key exchange, and any exposed public key.

**What is less exposed but not immune (Grover's algorithm):** symmetric ciphers and hashes get a quadratic security reduction. AES-256 retains roughly ~128-bit quantum security margin (generally considered strong); SHA-256 preimage resistance is reduced but remains substantial. Hash outputs/keys may need larger parameters over time.

### 7.2 What this means for dweb-bazaar components

| Component | Current cryptography / assumption | Quantum risk | Practical posture |
|---|---|---|---|
| XMR payments (Monero) | Ed25519/Monero key & signature primitives; private addresses/amounts | **High long-term** if Shor-capable CRQC exists (signatures/keys). Privacy features reduce some exposure patterns but do not make Monero quantum-safe. | Track Monero protocol upgrades; use fresh subaddresses (no reuse); minimize key exposure; plan migration path. |
| EVM identity/escrow rail (optional) | secp256k1 ECDSA (EIP-712/tx signatures) | **High** for exposed public keys; on-chain signatures are public forever. | Keep EVM rail optional/non-default; no secrets/PII on-chain; support PQ-signature migration when wallets/L2s support it. |
| dweb identity/signatures | ed25519 (current) | **High long-term** for signature forgery if keys/public keys are targeted. | Crypto-agility: versioned signature scheme field; support hybrid/PQC signatures later. |
| Tor/onion transport | Tor circuit/hidden-service crypto (evolving) | **Medium/High long-term** depending on Tor version/protocol. | Use latest Tor; enforce Tor mode; adopt Tor PQ/hybrid KEM when available. |
| Vault/storage encryption | Argon2id + AES-256-GCM | **Lower** (Grover-reduced margin still acceptable for AES-256) | Keep AES-256-GCM; monitor parameter guidance; rotate secrets. |
| Content hashes/anchors | SHA-256/512 hashes | **Medium** (Grover reduction) | Use SHA-256/512 now; support hash-agility (SHA-3/BLAKE3/longer outputs) for anchors. |

### 7.3 Role dweb-bazaar can play (supporting, not magical)

dweb-bazaar **cannot** claim to "solve quantum decryption" or make existing blockchains quantum-safe. Its realistic role is to be a **resilient, crypto-agile commerce layer** that reduces exposure and gives users an alternative security posture.

**Critical/supporting contributions:**
1. **Crypto-agility (core design requirement):** all signatures, key exchange, encryption, and hash anchors carry algorithm/version identifiers. This allows migration to NIST PQC/hybrid schemes (e.g., ML-KEM/Kyber for KEM, ML-DSA/Dilithium or SLH-DSA/SPHINCS+ for signatures) without redesigning the marketplace protocol.
2. **Reduced public attack surface:** no custodial pool, no central exchange-like key honeypot, no on-chain PII/secrets, minimal on-chain anchors (hashes only). The marketplace's sensitive data is local-first and encrypted.
3. **Defense in depth:** Tor transport + local vault + signed content + escrow state machine means compromise of one cryptographic layer does not automatically expose identity, funds metadata, and delivery data together.
4. **No address reuse / minimal key exposure:** fresh subaddress per order; avoid publishing long-lived spend keys; view-only default. This is good hygiene now and reduces future exposure patterns.
5. **Off-chain verified commerce:** listings/orders/receipts/disputes are verified by signatures off-chain; blockchain is used for settlement/optional anchoring, not as the source of all trust. This limits dependence on vulnerable public-ledger identity patterns.
6. **Optional EVM rail isolation:** EVM is optional and labeled lower-privacy/higher public exposure; XMR-native flow remains primary. Users are not forced into permanently public smart-contract escrow.
7. **Migration-ready transport:** Tor mode and onion services can adopt PQ/hybrid handshakes as Tor ships them; dweb-bazaar should not hardcode transport crypto assumptions.
8. **User control / sovereignty:** non-custodial local keys, local node options, and signed local audit logs reduce systemic exchange/custodian risk that amplifies market shocks.

### 7.4 What dweb-bazaar does NOT do

- Does **not** make Monero, Bitcoin, or EVM quantum-safe.
- Does **not** protect already-exposed on-chain public keys from a future CRQC.
- Does **not** provide a new "quantum-proof coin" or magical encryption.
- Does **not** eliminate market confidence/risk factors.
- Is **not** a substitute for protocol-level PQ upgrades in Monero/Tor/EVM wallets.

### 7.5 Engineering roadmap for quantum resilience

- **PQC-0 (design now):** algorithm-agile message formats (`sig_alg`, `kem_alg`, `hash_alg`, `version`); key-rotation and re-signing flows.
- **PQC-1 (prototype):** hybrid signatures for listings/orders (classical + PQ) in internal test mode; evaluate payload size/perf.
- **PQC-2 (transport):** adopt Tor builds/features with PQ/hybrid KEM when stable; test onion-service compatibility.
- **PQC-3 (settlement):** follow Monero and wallet-ecosystem PQ research; support upgraded wallet-rpc/protocol versions; keep escrow logic abstracted from curve-specific assumptions.
- **PQC-4 (Web3 rail):** if EVM rail is enabled, prefer AA/wallets/L2s that support PQ or hybrid signature schemes; keep anchors hash-only.
- **Operational:** AES-256 for at-rest encryption; no address reuse; short-lived session tokens; signed backup/rotation procedures.

## 8. Threat model summary

| Threat | Mitigation | Residual risk |
|---|---|---|
| IP leak (DNS/WebRTC/UDP) | Tor mode disables UDP/WebRTC/STUN; SOCKS enforced; leak test | Misconfiguration/user override |
| Payment linkage/address reuse | Fresh subaddress per order; no reuse | Monero chain-analysis limits; remote node metadata |
| Wallet node learns activity | Local/onion node preferred; warnings | Cost/UX of self-hosting node |
| Non-delivery fraud | 2-of-3 multisig escrow + signed evidence + timeout policy | Multisig UX; arbiter collusion |
| Operator exit scam | No operator, no custody | None at protocol level |
| Fake reviews/Sybil | Reviews require payment/escrow proof; local weighting | Wash trading possible |
| Spam/flooding | Hashcash, rate limits, signed packs, blocklists | Resourceful attacker |
| Forged/tampered packs | Content hash + ed25519/EIP-712 signatures | Key compromise |
| Arbiter collusion | Arbiter choice, reputation, transparent fee, evidence package | Open problem |
| Seed/key theft | Encrypted vault, localhost RPC auth, auto-lock, view-only default | Endpoint malware |
| Cross-identity linkage | Separate shop identity/wallet context | User discipline |

## 9. MVP execution plan

**P1 Spec (now):** finalize this concept paper from artifact + repo reality; confirm escrow UX and wallet mode.  
**P2 Scaffold:** create `dweb-bazaar` module in fork (`services/bazaar`, `server/api-bazaar.cjs`, UI page, docs).  
**P3 Wallet Phase A:** `monero-wallet-rpc` adapter, view-only/watch mode, subaddress-per-order, confirmation tracker, Tor SOCKS option.  
**P4 Escrow MVP:** 2-of-3 multisig wizard, arbiter registry, dispute package, signed order state machine, stagenet tests.  
**P5 Tor hardening:** enforce SOCKS-only marketplace mode, onion service publish, relay signing/rate limits, leak checks.  
**P6 Web3 integrity:** EIP-712 signatures + optional L2 identity/attestation anchor + optional EVM escrow rail.

## 10. Evaluation plan

- 20-50 containerized nodes on Monero stagenet; Tor in loop.
- Functional: order completion, multisig setup success, dispute resolution, timeout correctness.
- Performance: Tor vs direct latency, confirmation delay.
- Privacy: packet capture (no clearnet in Tor mode), address-reuse audit.
- Adversarial: spam flood, forged pack, fake review, arbiter collusion simulation.
- Baseline: compare trust assumptions vs centralized/federated marketplace.

## 11. Items to verify before implementation/submission

- Current Monero multisig RPC flow and wallet-rpc version compatibility.
- FCMP++ / Monero protocol roadmap status (do not hard-claim activation).
- Onion-service-only mode with zero UDP in chosen transports.
- Legal/ethical review for target jurisdiction/institution.
- Related work: OpenBazaar, RetoSwap, Bisq/Haveno lessons, Monero multisig docs, transaction proofs.


## v0.4 Prototype Update (2026-05-08)

- Merged store tabs into a single **My dweb store** GUI.
- Added demo digital-goods listings with visible **XMR price tags** and escrow-required labels.
- Added **XMR Wallet integration** sidebar panel and `/api/wallet/status` API.
- Installed Monero CLI/RPC locally on the test system (`monero-wallet-rpc`, `monero-wallet-cli`, v0.18.5.5) and detected it from the app.
- Wallet GUI is status-only: no seeds, spend keys, balances, or remote-node credentials are exposed.
- Local hosted test: `http://localhost:49737` (dweb server serving GUI + API).
- Security posture shown in GUI: 2-of-3 Monero multisig escrow, Tor-first transport, signed crypto-agile records, no on-chain PII/secrets, CAET-QC hash-chained escrow transcript + PQ canary signatures.
