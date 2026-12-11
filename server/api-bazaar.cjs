/**
 * dweb-bazaar API (scaffold)
 * Non-custodial P2P marketplace module for lawful digital goods.
 * Status: scaffold / MVP design. Endpoints are stubbed for P2-P4 implementation.
 */
const express = require('express');
const crypto = require('crypto');

function createBazaarRouter() {
  const router = express.Router();
  const listings = new Map(); // in-memory scaffold; replace with signed local store
  const orders = new Map();

  router.get('/status', (_req, res) => {
    res.json({
      ok: true,
      module: 'dweb-bazaar',
      status: 'scaffold',
      features: {
        escrow: '2-of-3-monero-multisig (planned)',
        wallet: 'monero-wallet-rpc view-only/managed (planned)',
        transport: 'tor-socks-enforced (planned)',
        web3: 'eip712+optional-l2-attestation (planned)'
      }
    });
  });

  // Listings (signed packs) - scaffold
  router.post('/listings', (req, res) => {
    const body = req.body || {};
    if (!body.title || !body.priceXmr || !body.seller) {
      return res.status(400).json({ ok: false, error: 'title, priceXmr, seller required' });
    }
    const id = `lst_${crypto.randomBytes(8).toString('hex')}`;
    const listing = {
      id,
      title: String(body.title).slice(0, 140),
      description: String(body.description || '').slice(0, 5000),
      priceXmr: String(body.priceXmr),
      currency: 'XMR',
      seller: body.seller,
      shopDweb: body.shopDweb || null,
      onion: body.onion || null,
      delivery: body.delivery || 'digital-download',
      escrowRequired: true,
      escrowType: '2of3-monero-multisig',
      createdAt: new Date().toISOString(),
      signature: body.signature || null // TODO: verify ed25519/EIP-712
    };
    listings.set(id, listing);
    res.status(201).json({ ok: true, listing });
  });

  router.get('/listings', (_req, res) => {
    res.json({ ok: true, listings: Array.from(listings.values()) });
  });

  // Orders + escrow state machine - scaffold
  router.post('/orders', (req, res) => {
    const body = req.body || {};
    const listing = listings.get(body.listingId);
    if (!listing) return res.status(404).json({ ok: false, error: 'listing not found' });
    const id = `ord_${crypto.randomBytes(8).toString('hex')}`;
    const order = {
      id,
      listingId: listing.id,
      buyer: body.buyer || 'anonymous',
      state: 'DRAFT',
      escrow: { type: '2of3-monero-multisig', arbiter: body.arbiter || null, multisigAddress: null },
      payment: { subaddress: null, confirmations: 0, requiredConfirmations: 10 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    orders.set(id, order);
    res.status(201).json({ ok: true, order });
  });

  router.get('/orders/:id', (req, res) => {
    const order = orders.get(req.params.id);
    if (!order) return res.status(404).json({ ok: false, error: 'order not found' });
    res.json({ ok: true, order });
  });

  router.post('/orders/:id/transition', (req, res) => {
    const order = orders.get(req.params.id);
    if (!order) return res.status(404).json({ ok: false, error: 'order not found' });
    const next = req.body?.state;
    const allowed = {
      DRAFT: ['MULTISIG_SETUP', 'CANCELLED'],
      MULTISIG_SETUP: ['FUNDED', 'CANCELLED'],
      FUNDED: ['DELIVERED', 'DISPUTED', 'REFUNDED'],
      DELIVERED: ['RELEASED', 'DISPUTED'],
      DISPUTED: ['RELEASED', 'REFUNDED'],
      RELEASED: [],
      REFUNDED: [],
      CANCELLED: []
    };
    if (!allowed[order.state] || !allowed[order.state].includes(next)) {
      return res.status(400).json({ ok: false, error: `invalid transition ${order.state} -> ${next}` });
    }
    order.state = next;
    order.updatedAt = new Date().toISOString();
    res.json({ ok: true, order });
  });

  return router;
}



function registerRoutes(router) {
  const { createBazaarRouter } = module.exports;
  // lightweight adapter: mount handlers directly on dweb Router style
  const listings = new Map();
  const orders = new Map();
  const crypto = require('crypto');

  router.get('/api/bazaar/status', (_req, res) => {
    res.writeHead(200, {'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});
    res.end(JSON.stringify({ ok:true, module:'dweb-bazaar', status:'scaffold', escrow:'2of3-monero-multisig-required-for-mvp', wallet:'monero-wallet-rpc-phase-a', transport:'tor-socks-enforced-planned', web3:'eip712-attestation-planned' }));
  });

  router.get('/api/bazaar/listings', (_req, res) => {
    res.writeHead(200, {'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});
    res.end(JSON.stringify({ ok:true, listings: Array.from(listings.values()) }));
  });

  router.post('/api/bazaar/listings', async (req, res) => {
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{
      try{ const b=JSON.parse(body||'{}');
        if(!b.title||!b.priceXmr||!b.seller){ res.writeHead(400,{'Content-Type':'application/json'}); return res.end(JSON.stringify({ok:false,error:'title, priceXmr, seller required'})); }
        const id=`lst_${crypto.randomBytes(8).toString('hex')}`;
        const listing={id,title:String(b.title).slice(0,140),description:String(b.description||'').slice(0,5000),priceXmr:String(b.priceXmr),currency:'XMR',seller:b.seller,shopDweb:b.shopDweb||null,onion:b.onion||null,delivery:b.delivery||'digital-download',escrowRequired:true,escrowType:'2of3-monero-multisig',createdAt:new Date().toISOString(),signature:b.signature||null};
        listings.set(id,listing); res.writeHead(201,{'Content-Type':'application/json'}); res.end(JSON.stringify({ok:true,listing}));
      }catch(e){ res.writeHead(400,{'Content-Type':'application/json'}); res.end(JSON.stringify({ok:false,error:'invalid json'})); }
    });
  });

  router.post('/api/bazaar/orders', async (req, res) => {
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{
      try{ const b=JSON.parse(body||'{}'); const listing=listings.get(b.listingId);
        if(!listing){ res.writeHead(404,{'Content-Type':'application/json'}); return res.end(JSON.stringify({ok:false,error:'listing not found'})); }
        const id=`ord_${crypto.randomBytes(8).toString('hex')}`;
        const order={id,listingId:listing.id,buyer:b.buyer||'anonymous',state:'DRAFT',escrow:{type:'2of3-monero-multisig',arbiter:b.arbiter||null,multisigAddress:null},payment:{subaddress:null,confirmations:0,requiredConfirmations:10},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
        orders.set(id,order); res.writeHead(201,{'Content-Type':'application/json'}); res.end(JSON.stringify({ok:true,order}));
      }catch(e){ res.writeHead(400,{'Content-Type':'application/json'}); res.end(JSON.stringify({ok:false,error:'invalid json'})); }
    });
  });
}

module.exports = { createBazaarRouter, registerRoutes };

