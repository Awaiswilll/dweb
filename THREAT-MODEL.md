# dweb Threat Model (Draft)

**Status:** Draft for Mozilla Fellowship LOI preparation  
**Date:** 2026-12-03  
**Scope:** `.dweb` domain registration/resolution, P2P peer discovery, proxy fetch, service management, AI build agent

## 1. System Overview

dweb is a self-hosted P2P dev portal. A node runs local services, registers `.dweb` names, discovers peers, resolves names across peers, and can proxy remote content into a built-in browser. The AI build agent can generate and run code.

**Assets to protect**
- Domain ownership and name integrity (`.dweb` names)
- Node integrity (service manager, process execution)
- Local network and internal services (SSRF target surface)
- User credentials / API keys (AI providers, future auth)
- Peer identity and signaling integrity
- Availability of the local node and registry

**Trust boundaries**
- Browser/UI ↔ local HTTP API (`/api/*`)
- Local node ↔ remote peers (discovery, domain query, P2P transfer)
- Local node ↔ arbitrary target URLs via `/api/proxy/fetch`
- AI agent ↔ local filesystem/process execution
- Node ↔ local disk persistence (`/tmp` today; should be durable, protected path)

## 2. Current Observations (from code review)

| Area | Current state | Risk |
|---|---|---|
| Domain registry persistence | `os.tmpdir()/dweb-domains.json` (`server/state.cjs`) | Ephemeral; can be wiped on reboot/cleanup; no integrity protection |
| Peer registry persistence | `os.tmpdir()/dweb-peers.json` | Ephemeral; spoofable/stale entries possible |
| Domain ownership | Random in-process `OWNER_KEY`; no public-key identity, no signatures | Anyone who can call API can register/overwrite locally; no verifiable ownership |
| Cross-peer resolution | Queries all peers, returns first answer (`api-domain.cjs`) | No trust model; malicious peer can answer authoritatively |
| Proxy fetch | `/api/proxy/fetch?url=` fetches arbitrary URL server-side | SSRF: can reach localhost/private network services |
| Service management | Starts/stops arbitrary stacks and ports | Command execution / abuse if API exposed beyond localhost |
| AI agent | Runs code generation/execution flows | Prompt injection, unsafe command execution, secret exfiltration |
| AuthN/AuthZ | No visible authentication on peer/API endpoints in reviewed files | Remote callers on reachable interfaces may invoke sensitive actions |
| Transport | HTTP; WebRTC/STUN mentioned; relay fallback | MITM on HTTP paths; relay trust/abuse concerns |

## 3. Threats and Mitigations

### T1 — Domain spoofing / hijack
- **Threat:** Attacker registers or answers a `.dweb` name they do not own.
- **Impact:** Traffic hijack, phishing, malicious content served under trusted name.
- **Current mitigation:** First-come local check only.
- **Required mitigation:** Public-key ownership; signed registration/announcement; signature verification on resolve; conflict resolution policy; transfer/revocation records.

### T2 — Ephemeral registry loss / tampering
- **Threat:** `/tmp` wipe loses domains; local file tampering alters records.
- **Impact:** Loss of name, denial of service, silent hijack.
- **Current mitigation:** JSON save/restore.
- **Required mitigation:** Durable data dir with permissions; atomic writes; backups; signed records; optional append-only log.

### T3 — SSRF via proxy fetch
- **Threat:** Attacker calls `/api/proxy/fetch?url=http://127.0.0.1:...` or cloud metadata/private IPs.
- **Impact:** Internal service exposure, metadata credential theft, lateral movement.
- **Current mitigation:** 10s timeout, 5MB cap, User-Agent. **No private-IP/scheme restriction observed.**
- **Required mitigation:** Allow only `http/https`; resolve DNS and block private/loopback/link-local/reserved ranges; block redirects to private ranges; require explicit opt-in allowlist for local targets; authenticate endpoint.

### T4 — Malicious peer responses
- **Threat:** Any connected peer can return a domain record.
- **Impact:** False resolution, phishing, cache poisoning (60s cache).
- **Current mitigation:** Cache TTL 60s.
- **Required mitigation:** Verify signed records against owner key; prefer local trusted/signed cache; mark unverified responses.

### T5 — Unauthenticated sensitive APIs
- **Threat:** Service start/stop, domain bind/unbind, proxy, AI endpoints callable by anyone who can reach port.
- **Impact:** Remote abuse if node exposed on LAN/public interface.
- **Current mitigation:** CORS headers; bind behavior unclear.
- **Required mitigation:** Default bind to localhost; token/session auth for mutating endpoints; CSRF protection for browser; audit log.

### T6 — AI agent code execution / prompt injection
- **Threat:** Prompted or generated code executes harmful commands; reads secrets.
- **Impact:** Host compromise, data exfiltration.
- **Current mitigation:** Not fully reviewed here; PHASE-STATUS reports process isolation plans.
- **Required mitigation:** Strong sandbox (container/VM/cgroups), allowlisted commands, secret redaction, human confirmation for destructive actions, network egress controls.

### T7 — Denial of service
- **Threat:** Large peer lists, query-all-peers fanout, proxy body accumulation, signal flooding.
- **Impact:** Resource exhaustion.
- **Current mitigation:** Some size/time caps (signals 100, proxy 5MB, request 1MB).
- **Required mitigation:** Rate limits, per-IP quotas, pagination bounds, backpressure, max peer query fanout.

## 4. Immediate Actions (before LOI submission)

1. **Publish this threat model** in the repo and link it from README/SECURITY.
2. **Add SSRF guard** to `/api/proxy/fetch`: allow only http/https, block localhost/private/link-local/reserved IP literals and resolved addresses.
3. **Make data dir configurable** and move defaults out of `/tmp` for durable mode.
4. **Document auth assumption**: default local-only; no remote exposure without explicit auth.
5. **Add tests** for proxy SSRF cases, domain resolution behavior, and peer query failure handling.
6. **Reconcile public claims**: do not claim signed ownership or shipped distro until implemented.

## 5. 12-Month Fellowship Security Plan

- **Q1:** Signed domain spec, key management model, threat model v1, durable registry prototype.
- **Q2:** Audit kit v1 (SSRF checks, bind/exposure checks, sandbox checks, dependency audit hooks), pilot with 3 orgs.
- **Q3:** Signed resolve/verify path, offline-first cache, audit kit v2 based on pilot findings.
- **Q4:** Independent review pass, replication package, public audit results, handover docs.

## 6. Out of Scope (for this fellowship slice)

- Full decentralised naming consensus across untrusted global network
- Token incentives / marketplace / CID content addressing
- Mobile clients
- Claiming production-grade security without third-party audit

*This is a draft working document. It should be reviewed and updated as the signed-domain and audit-kit work lands.*
