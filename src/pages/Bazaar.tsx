import { useEffect, useState } from 'react';

type Listing = {
  id: string;
  title: string;
  description?: string;
  priceXmr: string;
  seller: string;
  escrowRequired: boolean;
};

export default function Bazaar() {
  const [status, setStatus] = useState<any>(null);
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    fetch('/api/bazaar/status').then(r => r.json()).then(setStatus).catch(() => setStatus({ ok: false }));
    fetch('/api/bazaar/listings').then(r => r.json()).then(d => setListings(d.listings || [])).catch(() => {});
  }, []);

  const demo = listings.length ? listings : [
    { id: 'demo-1', title: 'AI Knowledge Pack', description: 'Signed digital knowledge bundle delivered P2P over dweb.', priceXmr: '0.015', seller: 'awais.dweb', escrowRequired: true },
    { id: 'demo-2', title: 'Secure Agent Workflow', description: 'Automation workflow package with verifiable receipt.', priceXmr: '0.025', seller: 'awais.dweb', escrowRequired: true },
    { id: 'demo-3', title: 'Private .dweb Site Template', description: 'Static site template for Tor-first publishing.', priceXmr: '0.010', seller: 'awais.dweb', escrowRequired: true },
    { id: 'demo-4', title: 'Threat Model Starter Kit', description: 'Editable threat-model templates for P2P apps.', priceXmr: '0.008', seller: 'awais.dweb', escrowRequired: true },
    { id: 'demo-5', title: 'Tor-First Deploy Guide', description: 'Step-by-step onion service + SOCKS hardening guide.', priceXmr: '0.012', seller: 'awais.dweb', escrowRequired: true },
    { id: 'demo-6', title: 'CAET-QC Escrow Blueprint', description: 'Crypto-agile escrow transcript spec with PQ canary fields.', priceXmr: '0.020', seller: 'awais.dweb', escrowRequired: true },
  ];

  return (
    <div style={{ padding: 28, maxWidth: 1120, margin: '0 auto', color: '#e8edf2', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#12202a,#1a2f24)', border: '1px solid #294235', borderRadius: 18, padding: 28, marginBottom: 22 }}>
        <div style={{ display: 'inline-block', padding: '6px 10px', borderRadius: 999, background: '#1f3a2f', color: '#9be3b8', fontSize: 12, marginBottom: 10 }}>
          dweb-bazaar • Tor-first • Non-custodial • Escrow required
        </div>
        <h1 style={{ margin: '0 0 8px 0', fontSize: 36 }}>My dweb store</h1>
        <p style={{ margin: 0, opacity: 0.88, maxWidth: 820, lineHeight: 1.6 }}>
          My static dweb store for lawful digital goods. Listings are signed, delivery is P2P, and settlement is designed for 2-of-3 Monero multisig escrow.
          <strong> CAET-QC</strong> (Crypto-Agile Escrow Transcript with Quantum Canaries) keeps escrow evidence hash-chained and migration-ready for post-quantum signatures.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 22 }}>
        {demo.map(l => (
          <div key={l.id} style={{ background: '#141a20', border: '1px solid #2a3440', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 12, color: '#93a4b5', marginBottom: 8 }}>{l.seller}</div>
            <h3 style={{ margin: '0 0 8px 0' }}>{l.title}</h3>
            <p style={{ margin: '0 0 14px 0', opacity: 0.82, lineHeight: 1.5, minHeight: 44 }}>{l.description}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: '#f0c674' }}>{l.priceXmr} XMR</strong>
              <span style={{ fontSize: 12, color: '#9be3b8' }}>{l.escrowRequired ? 'Escrow required' : ''}</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div style={{ background: '#141a20', border: '1px solid #2a3440', borderRadius: 14, padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>Security posture</h3>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, opacity: 0.9 }}>
            <li>2-of-3 Monero multisig escrow (buyer/seller/arbiter)</li>
            <li>Tor-first transport (no UDP/WebRTC in Tor mode)</li>
            <li>Signed listings/orders/receipts (crypto-agile)</li>
            <li>No on-chain PII or secrets</li>
            <li><strong>CAET-QC</strong>: hash-chained escrow transcript + PQ canary signatures</li>
          </ul>
        </div>
        <div style={{ background: '#141a20', border: '1px solid #2a3440', borderRadius: 14, padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>Store status</h3>
          <p style={{ marginTop: 0, opacity: 0.8 }}>Marketplace module status (public-safe):</p>
          <pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 12, color: '#b9c7d6' }}>{JSON.stringify(status ? { ok: status.ok, module: status.module, status: status.status, escrow: status.escrow, transport: status.transport, web3: status.web3, quantum: status.quantum } : null, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}
