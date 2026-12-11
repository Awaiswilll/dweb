import { useEffect, useState } from 'react';

export default function Wallet() {
  const [status, setStatus] = useState<any>(null);
  useEffect(() => { fetch('/api/wallet/status').then(r=>r.json()).then(setStatus).catch(()=>setStatus({ok:false})); }, []);
  const m = status?.monero || {};
  return (
    <div style={{ padding: 28, maxWidth: 1000, margin: '0 auto', color: '#e8edf2', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#1d1a12,#2a2416)', border: '1px solid #4a3f22', borderRadius: 18, padding: 28, marginBottom: 22 }}>
        <div style={{ display:'inline-block', padding:'6px 10px', borderRadius:999, background:'#3a2f14', color:'#f0c674', fontSize:12, marginBottom:10 }}>
          Non-custodial • view-only default • CAET-QC
        </div>
        <h1 style={{ margin: '0 0 8px 0', fontSize: 34 }}>XMR Wallet Integration</h1>
        <p style={{ margin:0, opacity:0.88, lineHeight:1.6 }}>
          Monero wallet integration for dweb-bazaar. This panel shows integration status only — no seeds, spend keys, or wallet balances are exposed in the GUI.
        </p>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:16 }}>
        <div style={{ background:'#141a20', border:'1px solid #2a3440', borderRadius:14, padding:18 }}>
          <h3 style={{ marginTop:0 }}>System install</h3>
          <div style={{ lineHeight:1.9 }}>
            <div><strong>Installed:</strong> {m.installed ? 'Yes' : 'Detecting / not found'}</div>
            <div><strong>monero-wallet-rpc:</strong> <span style={{opacity:0.85}}>{m.rpcPath || 'not detected'}</span></div>
            <div><strong>monero-wallet-cli:</strong> <span style={{opacity:0.85}}>{m.cliPath || 'not detected'}</span></div>
            <div><strong>Version:</strong> <span style={{opacity:0.85}}>{m.version || 'unknown'}</span></div>
          </div>
        </div>
        <div style={{ background:'#141a20', border:'1px solid #2a3440', borderRadius:14, padding:18 }}>
          <h3 style={{ marginTop:0 }}>Integration policy</h3>
          <ul style={{ margin:0, paddingLeft:18, lineHeight:1.8, opacity:0.9 }}>
            <li>Non-custodial (no seed/spend key in app)</li>
            <li>View-only default for seller detection</li>
            <li>Fresh subaddress per order</li>
            <li>2-of-3 multisig escrow (planned)</li>
            <li>Tor SOCKS for remote node (planned)</li>
            <li>CAET-QC signed escrow transcript</li>
          </ul>
        </div>
      </div>
      <div style={{ marginTop:16, background:'#141a20', border:'1px solid #2a3440', borderRadius:14, padding:18 }}>
        <h3 style={{ marginTop:0 }}>Integration status (public-safe)</h3>
        <pre style={{ whiteSpace:'pre-wrap', margin:0, fontSize:12, color:'#b9c7d6' }}>{JSON.stringify(status, null, 2)}</pre>
      </div>
    </div>
  );
}
