import { useEffect, useState } from 'react';

type Listing = {
  id: string;
  title: string;
  description?: string;
  priceXmr: string;
  seller: string;
  shopDweb?: string | null;
  escrowRequired: boolean;
};

export default function Bazaar() {
  const [status, setStatus] = useState<any>(null);
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    fetch('/api/bazaar/status').then(r => r.json()).then(setStatus).catch(() => setStatus({ ok: false }));
    fetch('/api/bazaar/listings').then(r => r.json()).then(d => setListings(d.listings || [])).catch(() => {});
  }, []);

  return (
    <div style={{ padding: 24, maxWidth: 980, margin: '0 auto', color: '#e8edf2' }}>
      <h1 style={{ marginBottom: 8 }}>dweb-bazaar</h1>
      <p style={{ opacity: 0.85, marginTop: 0 }}>
        Privacy-preserving P2P marketplace scaffold. XMR payments, mandatory 2-of-3 multisig escrow (planned), Tor-first transport, and Web3 integrity anchors.
      </p>
      <div style={{ background: '#141a20', border: '1px solid #2a3440', borderRadius: 12, padding: 16, marginBottom: 16 }}>
        <strong>Module status</strong>
        <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>{JSON.stringify(status, null, 2)}</pre>
      </div>
      <div style={{ background: '#141a20', border: '1px solid #2a3440', borderRadius: 12, padding: 16 }}>
        <strong>Listings (scaffold)</strong>
        {listings.length === 0 ? <p style={{ opacity: 0.75 }}>No listings yet. API scaffold is ready at <code>/api/bazaar</code>.</p> : (
          <ul>
            {listings.map(l => (
              <li key={l.id}><strong>{l.title}</strong> — {l.priceXmr} XMR {l.escrowRequired ? '(escrow required)' : ''}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
