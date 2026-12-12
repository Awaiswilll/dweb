import { useEffect, useState } from 'react';

export default function Wallet() {
  const [status, setStatus] = useState<any>(null);
  const [endpoint, setEndpoint] = useState('http://127.0.0.1:18083/json_rpc');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => { fetch('/api/wallet/status').then(r=>r.json()).then(setStatus).catch(()=>setStatus({ok:false})); }, []);
  const m = status?.monero || {};

  const testConnect = async () => {
    setTesting(true); setResult(null);
    try {
      const resp = await fetch('/api/wallet/connect-test', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ endpoint, username, password }) });
      const data = await resp.json();
      setResult(data);
    } catch (e:any) {
      setResult({ ok:false, error: e.message || 'Connection failed' });
    } finally { setTesting(false); }
  };

  return (
    <div style={{ padding: 28, maxWidth: 1000, margin: '0 auto', color: '#e8edf2', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#1d1a12,#2a2416)', border: '1px solid #4a3f22', borderRadius: 18, padding: 28, marginBottom: 22 }}>
        <div style={{ display:'inline-block', padding:'6px 10px', borderRadius:999, background:'#3a2f14', color:'#f0c674', fontSize:12, marginBottom:10 }}>
          Non-custodial • localhost-only • no secrets stored
        </div>
        <h1 style={{ margin: '0 0 8px 0', fontSize: 34 }}>XMR Wallet Integration</h1>
        <p style={{ margin:0, opacity:0.88, lineHeight:1.6 }}>
          Connect dweb to a local Monero wallet RPC (<code>monero-wallet-rpc</code>). This integration is status/connect-test only — no seeds, spend keys, or wallet files are stored by dweb.
        </p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:16, marginBottom:16 }}>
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
          <h3 style={{ marginTop:0 }}>How to connect (local)</h3>
          <ol style={{ margin:0, paddingLeft:18, lineHeight:1.8, opacity:0.9 }}>
            <li>Start <code>monero-wallet-rpc</code> locally (localhost only).</li>
            <li>Use a view-only wallet when possible.</li>
            <li>Enter local RPC URL + optional RPC auth below.</li>
            <li>Click <strong>Test connection</strong> (no secrets stored).</li>
          </ol>
          <pre style={{ marginTop:12, whiteSpace:'pre-wrap', fontSize:12, color:'#b9c7d6', background:'#0f1419', padding:12, borderRadius:8 }}>{`monero-wallet-rpc --stagenet --rpc-bind-port 18083 --disable-rpc-login --wallet-file /path/to/viewonly-wallet --password "..."`}</pre>
        </div>
      </div>

      <div style={{ background:'#141a20', border:'1px solid #2a3440', borderRadius:14, padding:18, marginBottom:16 }}>
        <h3 style={{ marginTop:0 }}>Connect local wallet RPC</h3>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:12 }}>
          <label style={{ display:'flex', flexDirection:'column', gap:6 }}>
            <span style={{ fontSize:12, color:'#93a4b5' }}>RPC endpoint (localhost only)</span>
            <input value={endpoint} onChange={e=>setEndpoint(e.target.value)} style={{ padding:'10px 12px', borderRadius:8, border:'1px solid #334252', background:'#0f1419', color:'#e8edf2' }} />
          </label>
          <label style={{ display:'flex', flexDirection:'column', gap:6 }}>
            <span style={{ fontSize:12, color:'#93a4b5' }}>RPC username (optional)</span>
            <input value={username} onChange={e=>setUsername(e.target.value)} style={{ padding:'10px 12px', borderRadius:8, border:'1px solid #334252', background:'#0f1419', color:'#e8edf2' }} />
          </label>
          <label style={{ display:'flex', flexDirection:'column', gap:6 }}>
            <span style={{ fontSize:12, color:'#93a4b5' }}>RPC password (optional)</span>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{ padding:'10px 12px', borderRadius:8, border:'1px solid #334252', background:'#0f1419', color:'#e8edf2' }} />
          </label>
        </div>
        <div style={{ marginTop:12, display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
          <button onClick={testConnect} disabled={testing} style={{ padding:'10px 14px', borderRadius:8, border:'1px solid #4a3f22', background:'#3a2f14', color:'#f0c674', cursor:'pointer' }}>{testing ? 'Testing...' : 'Test connection'}</button>
          <span style={{ fontSize:12, color:'#93a4b5' }}>Credentials are used for this test only and are not stored.</span>
        </div>
        {result && (
          <div style={{ marginTop:14, padding:12, borderRadius:8, background: result.connected ? '#13261b' : '#2a1717', border: `1px solid ${result.connected ? '#294235' : '#5a2a2a'}` }}>
            <strong style={{ color: result.connected ? '#9be3b8' : '#f2a6a6' }}>{result.connected ? 'Connected to local Monero wallet RPC' : 'Not connected'}</strong>
            <pre style={{ margin:'10px 0 0', whiteSpace:'pre-wrap', fontSize:12, color:'#b9c7d6' }}>{JSON.stringify({ ok: result.ok, connected: result.connected, endpoint: result.endpoint, version: result.version, error: result.error, note: result.note }, null, 2)}</pre>
          </div>
        )}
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
  );
}
