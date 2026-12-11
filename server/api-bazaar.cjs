/**
 * dweb-bazaar API (scaffold)
 * Non-custodial P2P marketplace module for lawful digital goods.
 * Status: scaffold / MVP design. Endpoints are stubbed for P2-P4 implementation.
 */
const crypto = require("crypto");

function registerRoutes(router) {
  const listings = new Map();
  const orders = new Map();

  router.get("/api/bazaar/status", (_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({
      ok: true,
      module: "dweb-bazaar",
      status: "scaffold",
      escrow: "2of3-monero-multisig-required-for-mvp",
      wallet: "monero-wallet-rpc-phase-a",
      transport: "tor-socks-enforced-planned",
      web3: "eip712-attestation-planned",
      quantum: "crypto-agile-pqc-roadmap-documented"
    }));
  });

  router.get("/api/bazaar/listings", (_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({ ok: true, listings: Array.from(listings.values()) }));
  });

  router.post("/api/bazaar/listings", async (req, res) => {
    let body = ""; req.on("data", c => body += c); req.on("end", () => {
      try {
        const b = JSON.parse(body || "{}");
        if (!b.title || !b.priceXmr || !b.seller) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ ok: false, error: "title, priceXmr, seller required" }));
        }
        const id = `lst_${crypto.randomBytes(8).toString("hex")}`;
        const listing = {
          id,
          title: String(b.title).slice(0, 140),
          description: String(b.description || "").slice(0, 5000),
          priceXmr: String(b.priceXmr),
          currency: "XMR",
          seller: b.seller,
          shopDweb: b.shopDweb || null,
          onion: b.onion || null,
          delivery: b.delivery || "digital-download",
          escrowRequired: true,
          escrowType: "2of3-monero-multisig",
          createdAt: new Date().toISOString(),
          signature: b.signature || null // TODO: verify ed25519/EIP-712; require sig_alg field for PQ agility
        };
        listings.set(id, listing);
        res.writeHead(201, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true, listing }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "invalid json" }));
      }
    });
  });

  router.post("/api/bazaar/orders", async (req, res) => {
    let body = ""; req.on("data", c => body += c); req.on("end", () => {
      try {
        const b = JSON.parse(body || "{}");
        const listing = listings.get(b.listingId);
        if (!listing) { res.writeHead(404, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ ok: false, error: "listing not found" })); }
        const id = `ord_${crypto.randomBytes(8).toString("hex")}`;
        const order = {
          id, listingId: listing.id, buyer: b.buyer || "anonymous", state: "DRAFT",
          escrow: { type: "2of3-monero-multisig", arbiter: b.arbiter || null, multisigAddress: null },
          payment: { subaddress: null, confirmations: 0, requiredConfirmations: 10 },
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        };
        orders.set(id, order);
        res.writeHead(201, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true, order }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "invalid json" }));
      }
    });
  });

  router.get("/api/bazaar/orders", (_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({ ok: true, orders: Array.from(orders.values()) }));
  });
}

module.exports = { registerRoutes };
