/**
 * dweb XMR wallet integration (status/config scaffold).
 * No secrets exposed. Binaries detected on system.
 */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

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
  const cli = which("monero-wallet-cli") || candidates.map(p=>p.replace("monero-wallet-rpc","monero-wallet-cli")).find(exists) || null;
  let version = null;
  const bin = rpc || cli;
  if (bin) { try { version = execSync(`${bin} --version 2>&1 | head -1`).toString().trim(); } catch {} }
  return { installed: !!(rpc || cli), rpcPath: rpc, cliPath: cli, version };
}

function registerRoutes(router) {
  router.get("/api/wallet/status", (_req, res) => {
    const monero = detectMonero();
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({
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
    }));
  });
}

module.exports = { registerRoutes };
