/**
 * Monero wallet RPC adapter (scaffold).
 * Intended to call local monero-wallet-rpc (localhost only, authenticated).
 * MVP: view-only/watch mode, create_address, get_balance/get_transfers, confirmation tracking.
 * Escrow phase: multisig prepare/make/exchange/import/sign/submit.
 */
class MoneroRpcAdapter {
  constructor({ endpoint = 'http://127.0.0.1:18083/json_rpc', authToken = null, socksProxy = null } = {}) {
    this.endpoint = endpoint;
    this.authToken = authToken;
    this.socksProxy = socksProxy; // use in Tor mode
  }

  async call(method, params = {}) {
    // TODO: implement JSON-RPC with localhost-only enforcement + auth + optional SOCKS agent.
    return { ok: false, stub: true, method, params, endpoint: this.endpoint };
  }

  async createSubaddress(accountIndex = 0, label = '') {
    return this.call('create_address', { account_index: accountIndex, label });
  }

  async getTransfers(opts = {}) {
    return this.call('get_transfers', { in: true, pending: true, ...opts });
  }
}

module.exports = { MoneroRpcAdapter };
