# CAET-QC

**Crypto-Agile Escrow Transcript with Quantum Canaries** — a privacy-preserving P2P marketplace module built on [dweb](https://github.com/Awaiswilll/dweb).

CAET-QC extends dweb with `dweb-bazaar`: a non-custodial store for lawful digital goods where listings/orders are signed, delivery is P2P, and settlement is designed around **2-of-3 Monero multisig escrow**. The CAET-QC mechanism makes escrow evidence **hash-chained, signed, and migration-ready** for post-quantum (PQ) signature schemes without claiming that Monero/EVM themselves are quantum-safe.

> Status: **P0 scaffold / testable local prototype**. Not production-ready. No custodial wallet, no real multisig RPC flow yet.

## Screenshots

| My dweb store (demo products + price tags) | XMR Wallet integration (status only, no secrets) |
|:---:|:---:|
| ![My dweb store](docs/screenshots/store-demo.png) | ![XMR Wallet integration](docs/screenshots/xmr-wallet-integration.png) |

| dweb GUI |
|:---:|
| ![dweb GUI](docs/screenshots/gui-main.png) |

## What this repo contains

This repository is a dweb fork/branch carrying the CAET-QC / `dweb-bazaar` module:

- **My dweb store** GUI (demo listings with XMR price tags, escrow-required labels)
- **XMR Wallet integration** panel (local Monero CLI/RPC detection; non-custodial; no seeds/spend keys/balances exposed)
- **Bazaar API** scaffold (`/api/bazaar/*`) for listings/orders/transitions
- **Wallet status API** (`/api/wallet/status`) for safe local integration status
- **CAET-QC crypto-agility primitives** (algorithm-agile envelopes, hash-chained escrow transcript, ed25519 verification hook, PQ signature slots)
- **Hardened Monero RPC adapter scaffold** (localhost default, auth token required, Tor/SOCKS guard for remote RPC)

## CAET-QC (novel concept)

**CAET-QC (Crypto-Agile Escrow Transcript with Quantum Canaries)** is an append-only, hash-chained escrow evidence log.

Each escrow event carries:
- `schema_version`, `type`, `created_at`, `nonce`
- `payload` + canonical `payload_hash`
- `prev_hash` (hash chain)
- `sig_alg`, `hash_alg`, `key_id`
- one or more signatures (`signatures[]`)

**Quantum canaries** are hybrid-signature slots for high-value events (e.g. Ed25519 now + ML-DSA/SLH-DSA when configured). Policy can migrate from classical-accepted to hybrid-required when PQ rollout/trigger conditions are met.

**What CAET-QC does NOT claim:** it does not make Monero or EVM quantum-safe. It makes marketplace evidence/control messages crypto-agile and migration-ready, and avoids sensitive on-chain data (hash anchors only, no PII/secrets).

## Security posture

- 2-of-3 Monero multisig escrow model (buyer/seller/arbiter) — *planned/enforced in protocol design; RPC flow scaffolded*
- Tor-first transport intent (no UDP/WebRTC in Tor mode) — *planned enforcement*
- Signed listings/orders/receipts (crypto-agile envelopes)
- No on-chain PII or secrets; no custodial key storage
- CAET-QC hash-chained escrow transcript + PQ canary signature slots
- Monero RPC guardrails: localhost default, auth token required, remote RPC blocked unless explicitly routed via SOCKS/Tor mode

## XMR wallet integration (local)

The app detects local Monero binaries and exposes **status only**:

- `monero-wallet-rpc`
- `monero-wallet-cli`

Expected local install path (used by this system): `/home/grok/.local/monero/`

The GUI shows integration status; it does **not** display seeds, spend keys, balances, or remote node credentials.

## Run locally (test)

```bash
# from repo root
npm install
npx vite build
PORT=49737 RELAY_PORT=49736 TCP_PORT=49738 node server/index.cjs
```

Open: http://localhost:49737

Quick API checks:
```bash
curl -s http://localhost:49737/api/bazaar/status
curl -s http://localhost:49737/api/wallet/status
```

## Key files

- `src/pages/Bazaar.tsx` — My dweb store GUI (demo products, CAET-QC/security posture)
- `src/pages/Wallet.tsx` — XMR Wallet integration GUI (status only)
- `server/api-bazaar.cjs` — Bazaar API scaffold (listings/orders/transitions)
- `server/api-wallet.cjs` — local Monero wallet integration status API
- `services/bazaar/crypto-agility.cjs` — CAET-QC crypto-agile envelope/hash/signature hooks
- `services/bazaar/escrow-state-machine.cjs` — hash-chained escrow transcript/state transitions
- `services/bazaar/monero-rpc-adapter.cjs` — hardened Monero RPC adapter scaffold
- `docs/dweb-bazaar-concept-paper.md` — concept paper (markdown)
- `docs/paper/` — LaTeX research paper source/images

## Research paper

- LaTeX source: `docs/paper/main.tex`
- Figures: `docs/paper/images/`
- Concept paper: `docs/dweb-bazaar-concept-paper.md`

The paper describes dweb-bazaar and the CAET-QC quantum-resilience/crypto-agility mechanism (defense-in-depth; no false "quantum-proof" claim).

## Safety / scope

- Lawful digital goods/services only.
- No custody of user funds.
- No secrets/PII on-chain.
- This is a research/prototype scaffold; security review and real Monero multisig/Tor enforcement are required before any production use.

## License

MIT (see `LICENSE`).
