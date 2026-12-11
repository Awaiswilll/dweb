# dweb-bazaar service (scaffold)

This folder contains the dweb-bazaar module scaffolding.

## Planned components
- `monero-rpc-adapter.js` - local `monero-wallet-rpc` adapter (view-only default, subaddress per order, confirmation polling, SOCKS support).
- `escrow-state-machine.js` - 2-of-3 Monero multisig escrow state machine and evidence package builder.
- `listing-store.js` - signed listing/order local store (SQLite/JSON), content-hash addressed.
- `tor-policy.js` - Tor-only enforcement checks (no UDP/WebRTC/STUN in marketplace mode).

## Security defaults
- Non-custodial: no seed/spend key plaintext.
- View-only seller mode by default.
- Fresh subaddress per order.
- Mandatory escrow option for MVP (2-of-3 multisig).
- Tor-only marketplace mode by default.
- No on-chain PII/secrets.
