/**
 * dweb-bazaar API (P0 scaffold)
 * Non-custodial P2P marketplace module for lawful digital goods.
 * P0 adds: crypto-agile envelopes, hash-chained escrow transcript (CAET-QC scaffold),
 * basic validation, and safer defaults.
 */
const crypto = require("crypto");
const { makeEnvelope, verifyEnvelopeSignatures, SUPPORTED_SIG_ALGS, SUPPORTED_HASH_ALGS } = require("../services/bazaar/crypto-agility.cjs");
const { canTransition, createEscrowTranscript, appendTransitionEvent } = require("../services/bazaar/escrow-state-machine.cjs");

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = ""; req.on("data", c => { body += c; if (body.length > 1_000_000) reject(new Error("body_too_large")); });
    req.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch (e) { reject(new Error("invalid_json")); } });
  });
}
function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
  res.end(JSON.stringify(obj));
}

function registerRoutes(router) {
  const listings = new Map();
  const orders = new Map();
  const transcripts = new Map();

  router.get("/api/bazaar/status", (_req, res) => {
    send(res, 200, {
      ok: true,
      module: "dweb-bazaar",
      status: "p0-scaffold",
      escrow: "2of3-monero-multisig-required-for-mvp",
      wallet: "monero-wallet-rpc-phase-a",
      transport: "tor-socks-enforced-planned",
      web3: "eip712-attestation-planned",
      quantum: { posture: "crypto-agile-pqc-roadmap", caet_qc: true, supported_sig_algs: Array.from(SUPPORTED_SIG_ALGS), supported_hash_algs: Array.from(SUPPORTED_HASH_ALGS) }
    });
  });

  router.get("/api/bazaar/listings", (_req, res) => {
    send(res, 200, { ok: true, listings: Array.from(listings.values()) });
  });

  router.post("/api/bazaar/listings", async (req, res) => {
    try {
      const b = await readJson(req);
      if (!b.title || !b.priceXmr || !b.seller) return send(res, 400, { ok: false, error: "title, priceXmr, seller required" });
      const id = `lst_${crypto.randomBytes(8).toString("hex")}`;
      const payload = {
        id,
        title: String(b.title).slice(0, 140),
        description: String(b.description || "").slice(0, 5000),
        priceXmr: String(b.priceXmr),
        currency: "XMR",
        seller: String(b.seller).slice(0, 120),
        shopDweb: b.shopDweb || null,
        onion: b.onion || null,
        delivery: b.delivery || "digital-download",
        escrowRequired: true,
        escrowType: "2of3-monero-multisig"
      };
      const envelope = makeEnvelope({ type: "LISTING", payload, keyId: b.key_id || null, sigAlg: b.sig_alg || "ed25519", hashAlg: b.hash_alg || "sha256", signatures: Array.isArray(b.signatures) ? b.signatures : [] });
      const sigCheck = envelope.signatures.length ? verifyEnvelopeSignatures(envelope) : { ok: null, results: [], note: "unsigned_scaffold_accepted" };
      const listing = { ...payload, envelope, signature_verification: sigCheck };
      listings.set(id, listing);
      send(res, 201, { ok: true, listing });
    } catch (e) {
      send(res, 400, { ok: false, error: e.message || "invalid_request" });
    }
  });

  router.post("/api/bazaar/orders", async (req, res) => {
    try {
      const b = await readJson(req);
      const listing = listings.get(b.listingId);
      if (!listing) return send(res, 404, { ok: false, error: "listing not found" });
      const id = `ord_${crypto.randomBytes(8).toString("hex")}`;
      const order = {
        id, listingId: listing.id, buyer: b.buyer || "anonymous", state: "DRAFT",
        escrow: { type: "2of3-monero-multisig", arbiter: b.arbiter || null, multisigAddress: null },
        payment: { subaddress: null, confirmations: 0, requiredConfirmations: 10 },
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      const transcript = createEscrowTranscript(id);
      const event = makeEnvelope({ type: "ORDER_CREATED", payload: { order_id: id, listing_id: listing.id, buyer: order.buyer }, keyId: b.key_id || null, signatures: Array.isArray(b.signatures) ? b.signatures : [] });
      transcript.events.push(event); transcript.head_hash = event.payload_hash;
      orders.set(id, order); transcripts.set(id, transcript);
      send(res, 201, { ok: true, order, transcript_head: transcript.head_hash });
    } catch (e) {
      send(res, 400, { ok: false, error: e.message || "invalid_request" });
    }
  });

  router.get("/api/bazaar/orders", (_req, res) => {
    send(res, 200, { ok: true, orders: Array.from(orders.values()) });
  });

  router.get(/^\/api\/bazaar\/orders\/([^/]+)$/, (req, res, match) => {
    const id = match?.[1];
    const order = orders.get(id);
    if (!order) return send(res, 404, { ok: false, error: "order not found" });
    send(res, 200, { ok: true, order, transcript: transcripts.get(id) || null });
  });

  router.post(/^\/api\/bazaar\/orders\/([^/]+)\/transition$/, async (req, res, match) => {
    try {
      const id = match?.[1];
      const order = orders.get(id);
      if (!order) return send(res, 404, { ok: false, error: "order not found" });
      const b = await readJson(req);
      const next = b.state;
      if (!canTransition(order.state, next)) return send(res, 400, { ok: false, error: `invalid transition ${order.state} -> ${next}` });
      const transcript = transcripts.get(id);
      const event = appendTransitionEvent(transcript, { orderId: id, from: order.state, to: next, actorKeyId: b.key_id || null, signatures: Array.isArray(b.signatures) ? b.signatures : [], meta: b.meta || {} });
      order.state = next; order.updatedAt = new Date().toISOString();
      send(res, 200, { ok: true, order, event, transcript_head: transcript.head_hash });
    } catch (e) {
      send(res, 400, { ok: false, error: e.message || "invalid_request" });
    }
  });
}

module.exports = { registerRoutes };
