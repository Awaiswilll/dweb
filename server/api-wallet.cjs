/**
 * dweb XMR wallet integration (status + local connect test).
 * Non-custodial: no seeds/spend keys stored or exposed.
 */
const { execSync } = require("child_process");
const fs = require("fs");

function which(bin) {
  try { return execSync(`which ${bin} 2>/dev/null`).toString().trim() || null; } catch { return null; }
}
function exists(p) { try { return fs.existsSync(p); } catch { return false; } }

function detectMonero() {
  const candidates = [
    "/home/grok/.local/monero/monero-wallet-rpc",
    "/home/grok/.local/monero/monero-wallet-cli",
    "/usr/local/bin/monero-wallet-rpc",
    "/usr/bin/monero-wallet-rpc",
  ];
  const rpc = which("monero-wallet-rpc") || candidates.find(exists) || null;
  const cli = which("monero-wallet-cli") || candidates.map(p => p.replace("monero-wallet-rpc", "monero-wallet-cli")).find(exists) || null;
  let version = null;
  const bin = rpc || cli;
  if (bin) { try { version = execSync(`${bin} --version 2>&1 | head -1`).toString().trim(); } catch {} }
  return { installed: !!(rpc || cli), rpcPath: rpc, cliPath: cli, version };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = ""; req.on("data", c => { body += c; if (body.length > 20000) reject(new Error("body_too_large")); });
    req.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("invalid_json")); } });
  });
}
function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
  res.end(JSON.stringify(obj));
}

function isLocalhost(urlStr) {
  try { const u = new URL(urlStr); return ["127.0.0.1","localhost","::1"].includes(u.hostname); } catch { return false; }
}

async function rpcCall(endpoint, method, params, auth) {
  const headers = { "Content-Type": "application/json" };
  if (auth && auth.username) {
    const basic = Buffer.from(`${auth.username}:${auth.password || ""}`).toString("base64");
    headers["Authorization"] = `Basic ${basic}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: "0", method, params: params || {} }),
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } finally { clearTimeout(timer); }
}

function registerRoutes(router) {
  router.get("/api/wallet/status", (_req, res) => {
    const monero = detectMonero();
    send(res, 200, {
      ok: true,
      integration: "dweb-xmr-wallet",
      mode: "non-custodial-scaffold",
      network: "stagenet-ready",
      integrationVisibleInUi: true,
      secretsExposed: false,
      monero,
      features: {
        viewOnlyDefault: true,
        freshSubaddressPerOrder: true,
        escrow: "2of3-multisig-planned",
        caetQc: true,
        torSocks: "planned"
      }
    });
  });

  router.post("/api/wallet/connect-test", async (req, res) => {
    try {
      const b = await readJson(req);
      const endpoint = String(b.endpoint || "http://127.0.0.1:18083/json_rpc");
      if (!isLocalhost(endpoint)) return send(res, 400, { ok: false, error: "Only localhost RPC endpoints are allowed (non-custodial safety policy)." });
      const auth = (b.username || b.password) ? { username: String(b.username || ""), password: String(b.password || "") } : null;
      // Non-sensitive probes only
      const version = await rpcCall(endpoint, "get_version", {}, auth);
      if (!version.ok || version.data?.error) {
        return send(res, 200, { ok: false, connected: false, endpoint, error: version.data?.error?.message || `RPC error (HTTP ${version.status})` });
      }
      const balance = await rpcCall(endpoint, "get_balance", { account_index: 0 }, auth);
      // Return only non-sensitive summary (no addresses, no seed)
      send(res, 200, {
        ok: true,
        connected: true,
        endpoint,
        version: version.data?.result || null,
        wallet: balance.ok && balance.data?.result ? {
          balanceAtomic: balance.data.result.balance,
          unlockedAtomic: balance.data.result.unlocked_balance,
          accountIndex: 0,
        } : null,
        note: "Connected to local monero-wallet-rpc. No secrets stored. Use view-only wallets when possible."
      });
    } catch (e) {
      const msg = (e && e.message) ? e.message : 'connect_test_failed';
      const friendly = msg.includes('fetch failed') || msg.includes('ECONNREFUSED') ? 'Could not reach local monero-wallet-rpc. Start monero-wallet-rpc on localhost and try again.' : msg;
      send(res, 200, { ok: false, connected: false, error: friendly });
    }
  });
}

module.exports = { registerRoutes };
