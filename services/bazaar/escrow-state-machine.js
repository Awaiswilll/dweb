/**
 * Escrow state machine (scaffold) for 2-of-3 Monero multisig.
 * States: DRAFT -> MULTISIG_SETUP -> FUNDED -> DELIVERED -> RELEASED/DISPUTED/REFUNDED
 */
const TRANSITIONS = {
  DRAFT: ['MULTISIG_SETUP', 'CANCELLED'],
  MULTISIG_SETUP: ['FUNDED', 'CANCELLED'],
  FUNDED: ['DELIVERED', 'DISPUTED', 'REFUNDED'],
  DELIVERED: ['RELEASED', 'DISPUTED'],
  DISPUTED: ['RELEASED', 'REFUNDED'],
  RELEASED: [],
  REFUNDED: [],
  CANCELLED: []
};

function canTransition(from, to) {
  return Array.isArray(TRANSITIONS[from]) && TRANSITIONS[from].includes(to);
}

function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid escrow transition: ${from} -> ${to}`);
  }
  return true;
}

module.exports = { TRANSITIONS, canTransition, assertTransition };
