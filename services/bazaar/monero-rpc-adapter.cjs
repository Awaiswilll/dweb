/**
 * Monero wallet RPC adapter (P0 hardened scaffold).
 * Enforces localhost-by-default, auth token presence, timeout, and Tor/SOCKS guardrails.
 * Real RPC transport is intentionally not enabled in this scaffold.
 */
const { URL } = require("url");

class MoneroRpcAdapter {
  constructor({ endpoint = "http://127.0.0.1:18083/json_rpc", authToken = null, socksProxy = null, torMode = false, timeoutMs = 10000 } = {}) {
    this.endpoint = endpoint;
    this.authToken = authToken;
    this.socksProxy = socksProxy;
    this.torMode = torMode;
    this.timeoutMs = timeoutMs;
    this._validateEndpoint();
  }

  _validateEndpoint() {
    const u = new URL(this.endpoint);
    const host = u.hostname;
    const local = host === "127.0.0.1" || host === "localhost" || host === "::1";
    if (!local) {
      if (this.torMode && !this.socksProxy) {
        throw new Error("Remote monero-wallet-rpc in Tor mode requires socksProxy; refusing clearnet metadata leak");
      }
      if (!this.torMode) {
        // allow only with explicit opt-in in future; scaffold blocks by default
        throw new Error("Remote monero-wallet-rpc blocked by default; use localhost or Tor SOCKS proxy");
      }
    }
    if (!this.authToken) {
      throw new Error("authToken required for monero-wallet-rpc adapter");
    }
  }

  async call(method, params = {}) {
    // TODO: implement JSON-RPC over HTTP with timeout + optional SOCKS agent. Never log secrets.
    return { ok: false, stub: true, method, params, endpoint: this.endpoint, torMode: this.torMode, socksProxy: !!this.socksProxy };
  }

  async createSubaddress(accountIndex = 0, label = "") {
    return this.call("create_address", { account_index: accountIndex, label });
  }

  async getTransfers(opts = {}) {
    return this.call("get_transfers", { in: true, pending: true, ...opts });
  }
}

module.exports = { MoneroRpcAdapter };
