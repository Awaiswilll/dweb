/**
 * Escrow state machine + append-only transcript (CAET-QC scaffold).
 * States: DRAFT -> MULTISIG_SETUP -> FUNDED -> DELIVERED -> RELEASED/DISPUTED/REFUNDED
 */
const { makeEnvelope, hashPayload } = require("./crypto-agility.cjs");

const TRANSITIONS = {
  DRAFT: ["MULTISIG_SETUP", "CANCELLED"],
  MULTISIG_SETUP: ["FUNDED", "CANCELLED"],
  FUNDED: ["DELIVERED", "DISPUTED", "REFUNDED"],
  DELIVERED: ["RELEASED", "DISPUTED"],
  DISPUTED: ["RELEASED", "REFUNDED"],
  RELEASED: [],
  REFUNDED: [],
  CANCELLED: []
};

function canTransition(from, to) {
  return Array.isArray(TRANSITIONS[from]) && TRANSITIONS[from].includes(to);
}

function assertTransition(from, to) {
  if (!canTransition(from, to)) throw new Error(`Invalid escrow transition: ${from} -> ${to}`);
  return true;
}

function createEscrowTranscript(orderId) {
  return { order_id: orderId, events: [], head_hash: null };
}

function appendTransitionEvent(transcript, { orderId, from, to, actorKeyId = null, signatures = [], meta = {} }) {
  assertTransition(from, to);
  const payload = { order_id: orderId, from, to, meta };
  const envelope = makeEnvelope({ type: "ESCROW_TRANSITION", payload, keyId: actorKeyId, prevHash: transcript.head_hash, signatures });
  transcript.events.push(envelope);
  transcript.head_hash = envelope.payload_hash;
  return envelope;
}

module.exports = { TRANSITIONS, canTransition, assertTransition, createEscrowTranscript, appendTransitionEvent, hashPayload };
