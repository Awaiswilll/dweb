# Replication Artifacts — dweb / Mozilla Fellowship LOI

This folder contains artifacts used to support the LOI claims and to make the demo reproducible.

## Contents

| File | Purpose |
|---|---|
| `two-instance-demo.log` | Local two-instance domain register/bind/resolve demo captured 2026-12-03 |
| `p1-p5-prompts.md` | The 5 AI evaluation prompts referenced in the preprint (P1–P5) |
| `run-two-instance-demo.sh` | Script to reproduce the local two-instance domain resolution demo |
| `latency-template.csv` | Template for recording latency measurements (n=10 per scenario) |

## What this proves (and what it does not)

**Proves:** On a single machine, two dweb instances can discover each other and resolve a `.dweb` domain registered on one instance from the other via HTTP peer query. The basic register → bind → resolve → cross-peer resolve loop works.

**Does not prove:** NAT traversal across real networks, DHT resolution performance, WAN latency, signed ownership, durable registry, or security under adversarial peers. Those are explicitly called out as gaps/future work.

## How to reproduce the local demo

```bash
cd /path/to/dweb
bash replication/run-two-instance-demo.sh
```

Requirements: Node.js >= 18, Python 3 (for pretty JSON), curl, bash.

## Preprint reference

- Paper: *dweb OS: A Decentralized P2P OS for Self-Hosted Cloud Infra and AI Development*
- Preprints.org manuscript: 202611.1352 (Nov 12, 2026)
- Evaluation claims in LOI are taken from the paper's single-network evaluation; see paper for methodology and limitations.
