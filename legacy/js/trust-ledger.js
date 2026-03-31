/**
 * SevakOS Trust Ledger
 * Immutable blockchain simulation for accountability
 * SHA-256 hash chaining (simulated via crypto-like hash function)
 */

const TrustLedger = (() => {
  'use strict';

  const GENESIS_HASH = '0000000000000000sevakos_genesis_block_2026';

  // ═══════════════════════════════════════════════
  // HASH FUNCTION (simulated SHA-256)
  // ═══════════════════════════════════════════════
  function simHash(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
      hash = hash & hash; // Convert to 32-bit int
    }
    const base = Math.abs(hash).toString(16).padStart(8, '0');
    // Extend to 64 chars like a SHA-256
    let extended = '';
    for (let i = 0; i < 8; i++) {
      let part = 0;
      for (let j = 0; j < str.length; j += (i + 1)) {
        part ^= ((str.charCodeAt(j % str.length) * (i + 3)) ^ (j * 7));
      }
      extended += Math.abs(part).toString(16).padStart(8, '0');
    }
    return (base + extended).substring(0, 64);
  }

  // ═══════════════════════════════════════════════
  // BLOCK STRUCTURE
  // ═══════════════════════════════════════════════
  function createBlock(prevHash, txData) {
    const blockIndex = SevakState.get('trustLedger.blockCount') + 1;
    const timestamp = Date.now();

    const blockData = {
      index: blockIndex,
      timestamp,
      previousHash: prevHash,
      data: txData,
      nonce: Math.floor(Math.random() * 100000)
    };

    const hash = simHash(JSON.stringify(blockData));

    return {
      ...blockData,
      hash,
      confirmed: true
    };
  }

  // ═══════════════════════════════════════════════
  // LOG TRANSACTION
  // ═══════════════════════════════════════════════
  function log(txData) {
    const state = SevakState.getState();
    const ledger = state.trustLedger;

    const prevHash = ledger.lastHash || GENESIS_HASH;

    const transaction = {
      txId: `0x${SevakState.generateHash(64)}`,
      type: txData.type,
      actor: txData.actor || 'System',
      details: txData.details || '',
      amount: txData.amount || null,
      metadata: txData.data || {},
      timestamp: Date.now(),
      network: 'Polygon Mumbai',
      status: 'confirmed',
      gasUsed: `${Math.floor(Math.random() * 50000 + 21000)} wei`
    };

    const block = createBlock(prevHash, transaction);

    // Update state via push (immutable append-only)
    ledger.chain.push(block);
    ledger.blockCount = block.index;
    ledger.txCount++;
    ledger.lastHash = block.hash;
    ledger.integrity = verifyChain(ledger.chain);

    // Feed item
    SevakState.addFeedItem({
      type: mapTypeToFeedType(txData.type),
      icon: mapTypeToIcon(txData.type),
      title: formatTxTitle(txData),
      desc: txData.details || '',
      extra: txData.amount ? `₹${txData.amount.toLocaleString()}` : null
    });

    SevakState.emit('ledger:block-added', block);
    SevakState.emit('ledger:updated', ledger);

    return block;
  }

  // ═══════════════════════════════════════════════
  // CHAIN VERIFICATION
  // ═══════════════════════════════════════════════
  function verifyChain(chain) {
    if (chain.length === 0) return true;

    for (let i = 1; i < chain.length; i++) {
      const block = chain[i];
      const prevBlock = chain[i - 1];

      // Verify hash link
      if (block.previousHash !== prevBlock.hash) return false;

      // Verify own hash
      const recomputed = simHash(JSON.stringify({
        index: block.index,
        timestamp: block.timestamp,
        previousHash: block.previousHash,
        data: block.data,
        nonce: block.nonce
      }));
      if (recomputed !== block.hash) return false;
    }
    return true;
  }

  // ═══════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════
  function mapTypeToFeedType(type) {
    const map = {
      REPORT_SUBMITTED: 'info',
      PROPOSAL_CREATED: 'moderate',
      KARMA_CONTRIBUTED: 'success',
      PROPOSAL_FUNDED: 'success',
      SBT_MINTED: 'info',
      VOLUNTEER_DEPLOYED: 'info',
      SYSTEM_INIT: 'info'
    };
    return map[type] || 'info';
  }

  function mapTypeToIcon(type) {
    const map = {
      REPORT_SUBMITTED: 'fas fa-file-alt',
      PROPOSAL_CREATED: 'fas fa-vote-yea',
      KARMA_CONTRIBUTED: 'fas fa-coins',
      PROPOSAL_FUNDED: 'fas fa-check-circle',
      SBT_MINTED: 'fas fa-certificate',
      VOLUNTEER_DEPLOYED: 'fas fa-user-check',
      SYSTEM_INIT: 'fas fa-power-off'
    };
    return map[type] || 'fas fa-circle';
  }

  function formatTxTitle(txData) {
    const titles = {
      REPORT_SUBMITTED: '📋 New Crisis Report',
      PROPOSAL_CREATED: '🗳️ Proposal Created',
      KARMA_CONTRIBUTED: '💰 Karma Contributed',
      PROPOSAL_FUNDED: '✅ Proposal Funded',
      SBT_MINTED: '🏅 SBT Credential Minted',
      VOLUNTEER_DEPLOYED: '🚀 Volunteer Deployed',
      SYSTEM_INIT: '⚡ System Initialized'
    };
    return titles[txData.type] || txData.type;
  }

  function getAll() {
    return SevakState.get('trustLedger.chain') || [];
  }

  function exportCSV() {
    const chain = getAll();
    const headers = ['Block#', 'TxHash', 'Timestamp', 'Type', 'Actor', 'Details', 'Amount', 'Status', 'Network'];
    const rows = chain.map(block => {
      const tx = block.data;
      return [
        block.index,
        tx.txId?.substring(0, 18) + '...',
        new Date(block.timestamp).toISOString(),
        tx.type,
        tx.actor,
        tx.details?.replace(/,/g, ';'),
        tx.amount || '',
        tx.status,
        tx.network
      ].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  // Initialize genesis
  function init() {
    const genesis = {
      index: 0,
      timestamp: Date.now(),
      previousHash: '0000000000000000',
      hash: GENESIS_HASH,
      data: {
        type: 'GENESIS',
        actor: 'SevakOS',
        details: 'SevakOS Trust Ledger Initialized — CortexX Hackathon 2026',
        status: 'confirmed',
        network: 'Polygon Mumbai'
      },
      nonce: 0,
      confirmed: true
    };

    const ledger = SevakState.get('trustLedger');
    if (ledger && ledger.chain.length === 0) {
      ledger.chain.push(genesis);
      ledger.blockCount = 0;
      ledger.lastHash = GENESIS_HASH;
    }

    SevakState.emit('ledger:initialized', genesis);
  }

  return {
    log,
    getAll,
    verifyChain,
    exportCSV,
    init
  };
})();
