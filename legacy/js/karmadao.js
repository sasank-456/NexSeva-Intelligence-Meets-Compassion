/**
 * SevakOS KarmaDAO Module
 * Layer 4: Community Governance & Funding
 * Smart contract treasury simulation, voting, SBT credentials
 */

const KarmaDAOUI = (() => {
  'use strict';

  function init() {
    bindCreateProposal();
    bindContribute();
    bindMintSBT();
    bindConnectWallet();
    bindPresetAmounts();

    // Subscribe to state
    SevakState.on('karmadao:proposal-created', onProposalCreated);
    SevakState.on('karmadao:contribution', onContribution);
    SevakState.on('karmadao:proposal-funded', onProposalFunded);
    SevakState.on('karmadao:sbt-minted', onSBTMinted);
    SevakState.on('karmadao:wallet-connected', onWalletConnected);
    SevakState.on('karmadao:updated', onDAOUpdated);
    SevakState.on('system:reset', clearUI);

    renderProposals();
    renderSBTs();
    updateTreasuryDisplay();
    updateProposalSelector();

    console.log('[KarmaDAO] Initialized');
  }

  // ═══════════════════════════════════════════════
  // WALLET
  // ═══════════════════════════════════════════════
  function bindConnectWallet() {
    const btn = document.getElementById('connectWalletBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Connecting…';
      await delay(1000);

      const wallet = SevakState.connectWallet();
      showToast(`✅ Wallet connected: ${wallet.address}`, 'success');

      btn.disabled = false;
      btn.innerHTML = '✓ Connected';
      btn.classList.add('btn-success');

      // Show transaction notification
      showTxNotification(`Wallet Connected — Karma Balance: ₹${wallet.karmaBalance.toLocaleString()}`);
    });
  }

  function onWalletConnected(wallet) {
    document.getElementById('walletAddr').textContent = wallet.address;
    document.getElementById('karmaBalance').textContent = wallet.karmaBalance.toLocaleString();
  }

  // ═══════════════════════════════════════════════
  // PROPOSALS
  // ═══════════════════════════════════════════════
  function bindCreateProposal() {
    const btn = document.getElementById('createProposalBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      // Grab top incident from CrisisGrid
      const incidents = SevakState.getState().crisisgrid.incidents;
      if (!incidents.length) {
        showToast('No active incidents to create proposals for. Generate demo data first.', 'warning');
        return;
      }
      const topIncident = incidents[0];
      const proposal = SevakState.createProposal(topIncident);
      showToast(`✅ Proposal created: ${proposal.title}`, 'success');
    });
  }

  function onProposalCreated(proposal) {
    renderProposals();
    updateTreasuryDisplay();
    updateProposalSelector();
    showTxNotification(`Proposal Created: ${proposal.title.substring(0, 35)}…`);
  }

  function onProposalFunded(proposal) {
    renderProposals();
    updateTreasuryDisplay();
    showTxNotification(`🎉 Proposal FUNDED: ₹${proposal.raisedAmount.toLocaleString()} disbursed!`);
    showToast(`✅ Smart contract executed — ₹${proposal.raisedAmount.toLocaleString()} sent to ${proposal.beneficiary}`, 'success');
  }

  function onContribution({ proposal, amount }) {
    renderProposals();
    updateTreasuryDisplay();
  }

  function onDAOUpdated() {
    renderProposals();
    updateTreasuryDisplay();
    renderSBTs();
  }

  function renderProposals() {
    const container = document.getElementById('proposalsList');
    if (!container) return;

    const proposals = SevakState.getState().karmadao.proposals;
    if (!proposals.length) {
      container.innerHTML = `
        <div class="feed-empty">
          <i class="fas fa-vote-yea"></i>
          <p>No proposals yet<br/><small>Select a crisis from NeedPulse to auto-generate</small></p>
        </div>
      `;
      return;
    }

    container.innerHTML = proposals.map(p => renderProposalCard(p)).join('');

    // Bind vote buttons
    container.querySelectorAll('.btn-vote-for').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        voteOnProposal(id, 'for');
      });
    });

    container.querySelectorAll('.btn-view-proposal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        showProposalModal(id);
      });
    });
  }

  function renderProposalCard(p) {
    const pct = Math.min(100, Math.round((p.raisedAmount / p.requestedAmount) * 100));
    const votePct = p.votes.total > 0 ? Math.round((p.votes.for / p.votes.total) * 100) : 0;
    const timeLeft = p.status === 'active' ? getTimeLeft(p.endsAt) : null;

    return `
      <div class="proposal-card">
        <div class="proposal-header">
          <div class="proposal-title">${p.title}</div>
          <div class="proposal-status ${p.status}">${p.status.toUpperCase()}</div>
        </div>
        <div class="proposal-desc">${p.description?.substring(0, 120)}…</div>
        <div class="proposal-meta">
          <span>🏦 ${p.beneficiary}</span>
          <span>📍 ${p.ward}</span>
          ${timeLeft ? `<span>⏱️ ${timeLeft}</span>` : ''}
          <span>👤 ${p.contributors.length} contributors</span>
        </div>

        <!-- Funding Progress -->
        <div style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:4px">
            <span>Funding: ₹${p.raisedAmount.toLocaleString()} / ₹${p.requestedAmount.toLocaleString()}</span>
            <span>${pct}%</span>
          </div>
          <div class="vote-bar">
            <div class="vote-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,var(--stable),var(--accent))"></div>
          </div>
        </div>

        <!-- Vote Bar -->
        <div class="vote-bar-wrap">
          <div class="vote-bar">
            <div class="vote-bar-fill" style="width:${votePct}%"></div>
          </div>
          <div class="vote-counts">
            <span>✓ ${p.votes.for} FOR (${votePct}%)</span>
            <span>✗ ${p.votes.against} AGAINST</span>
          </div>
        </div>

        <div class="proposal-actions">
          ${p.status === 'active' ? `
            <button class="btn-primary sm btn-vote-for" data-id="${p.id}">
              <i class="fas fa-thumbs-up"></i> Vote For
            </button>
          ` : ''}
          <button class="btn-secondary sm btn-view-proposal" data-id="${p.id}">
            <i class="fas fa-eye"></i> View Details
          </button>
        </div>
      </div>
    `;
  }

  function voteOnProposal(proposalId, direction) {
    const state = SevakState.getState();
    const proposal = state.karmadao.proposals.find(p => p.id === proposalId);
    if (!proposal) return;

    proposal.votes[direction]++;
    proposal.votes.total++;

    SevakState.emit('karmadao:vote', { proposalId, direction });
    SevakState.emit('karmadao:updated');
    showToast(`Vote cast: ${direction.toUpperCase()} for "${proposal.title}"`, 'success');

    TrustLedger.log({
      type: 'PROPOSAL_CREATED',
      actor: state.karmadao.wallet.address || 'Community Member',
      details: `Vote ${direction} — ${proposal.title}`,
      amount: null,
      data: { proposalId, direction }
    });
  }

  function showProposalModal(proposalId) {
    const proposals = SevakState.getState().karmadao.proposals;
    const proposal = proposals.find(p => p.id === proposalId);
    if (!proposal) return;

    const modal = document.getElementById('proposalModal');
    const body = document.getElementById('proposalModalBody');
    if (!modal || !body) return;

    const pct = Math.min(100, Math.round((proposal.raisedAmount / proposal.requestedAmount) * 100));

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:18px">
        <div>
          <div style="font-size:18px;font-weight:800;color:var(--text-primary);margin-bottom:6px">${proposal.title}</div>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.6">${proposal.description}</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div style="background:var(--bg-tertiary);border-radius:8px;padding:14px">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Requested</div>
            <div style="font-size:22px;font-weight:800;color:var(--accent);font-family:'JetBrains Mono',monospace">₹${proposal.requestedAmount.toLocaleString()}</div>
          </div>
          <div style="background:var(--bg-tertiary);border-radius:8px;padding:14px">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Raised</div>
            <div style="font-size:22px;font-weight:800;color:var(--stable);font-family:'JetBrains Mono',monospace">₹${proposal.raisedAmount.toLocaleString()}</div>
          </div>
          <div style="background:var(--bg-tertiary);border-radius:8px;padding:14px">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Beneficiary</div>
            <div style="font-size:13px;color:var(--text-primary);font-weight:600">${proposal.beneficiary}</div>
          </div>
          <div style="background:var(--bg-tertiary);border-radius:8px;padding:14px">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Status</div>
            <div style="font-size:13px;font-weight:700;color:${proposal.status === 'funded' ? 'var(--stable)' : 'var(--moderate)'}">${proposal.status.toUpperCase()}</div>
          </div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-bottom:6px">
            <span>Funding Progress</span><span>${pct}%</span>
          </div>
          <div class="vote-bar" style="height:8px">
            <div class="vote-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>

        ${proposal.contributors.length ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:8px">Contributors</div>
            ${proposal.contributors.slice(0, 5).map(c => `
              <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:12px">
                <span style="color:var(--text-secondary)">${c.contributor}</span>
                <span style="color:var(--stable)">₹${c.amount.toLocaleString()}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${proposal.status === 'active' ? `
          <div style="display:flex;gap:10px">
            <input type="number" id="modalContrib" class="sevak-input" placeholder="Amount (₹)" style="flex:1" min="10" />
            <button class="btn-primary" id="modalContribBtn" data-id="${proposal.id}">
              <i class="fas fa-coins"></i> Contribute
            </button>
          </div>
        ` : `<div class="feed-item success" style="margin:0"><i class="fas fa-check-circle" style="color:var(--stable)"></i> <span>This proposal has been funded and executed on-chain</span></div>`}
      </div>
    `;

    modal.style.display = 'flex';

    // Bind modal contribute
    document.getElementById('modalContribBtn')?.addEventListener('click', () => {
      const amt = parseInt(document.getElementById('modalContrib')?.value) || 0;
      if (amt < 10) { showToast('Minimum contribution is ₹10', 'warning'); return; }
      const wallet = SevakState.getState().karmadao.wallet;
      SevakState.contributeKarma(proposal.id, amt, wallet.address || 'Community Member');
      showToast(`✅ ₹${amt.toLocaleString()} contributed!`, 'success');
      modal.style.display = 'none';
    });

    // Close modal
    document.getElementById('closeProposalModal')?.addEventListener('click', () => {
      modal.style.display = 'none';
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
  }

  // ═══════════════════════════════════════════════
  // CONTRIBUTE
  // ═══════════════════════════════════════════════
  function bindContribute() {
    const btn = document.getElementById('contributeBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const proposalId = document.getElementById('contributeProposal')?.value;
      const amount = parseInt(document.getElementById('karmaAmount')?.value) || 0;

      if (!proposalId || proposalId === 'none') {
        showToast('Please select a proposal', 'warning');
        return;
      }
      if (amount < 10) {
        showToast('Minimum contribution is ₹10', 'warning');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Processing on Polygon…';

      await delay(1500);

      const wallet = SevakState.getState().karmadao.wallet;
      const result = SevakState.contributeKarma(proposalId, amount, wallet.address || 'Community Member');

      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-coins"></i> Contribute Karma';

      if (result) {
        showToast(`✅ ₹${amount.toLocaleString()} contributed! TX confirmed on Polygon.`, 'success');
        showTxNotification(`Karma Contributed — ₹${amount.toLocaleString()} → ${result.title}`);
        document.getElementById('karmaAmount').value = '';
      }
    });
  }

  function bindPresetAmounts() {
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const amount = parseInt(btn.dataset.amount) || 0;
        const input = document.getElementById('karmaAmount');
        if (input) input.value = amount;
      });
    });
  }

  function updateProposalSelector() {
    const select = document.getElementById('contributeProposal');
    if (!select) return;

    const proposals = SevakState.getState().karmadao.proposals.filter(p => p.status === 'active');
    if (!proposals.length) {
      select.innerHTML = '<option value="none">No active proposals</option>';
      return;
    }

    select.innerHTML = proposals.map(p => `
      <option value="${p.id}">${p.title} (₹${(p.requestedAmount - p.raisedAmount).toLocaleString()} needed)</option>
    `).join('');
  }

  // ═══════════════════════════════════════════════
  // SBTs
  // ═══════════════════════════════════════════════
  function bindMintSBT() {
    const btn = document.getElementById('mintSBTBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>';
      await delay(1200);

      const names = ['Ramesh Kumar', 'Priya Nair', 'Arjun Singh', 'Deepa Menon', 'Vijay Rajan', 'Kavitha Sundaram'];
      const skillSets = [
        ['Flood Rescue', 'Medical First Aid', 'Evacuation'],
        ['Logistics', 'Food Distribution', 'Coordination'],
        ['Structural Assessment', 'Infrastructure', 'Engineering'],
        ['Counseling', 'Child Care', 'Community Outreach'],
        ['Water Purification', 'Sanitation', 'Public Health'],
        ['Translation', 'Communication', 'Documentation']
      ];
      const idx = Math.floor(Math.random() * names.length);
      const volunteers = SevakState.getState().crisisgrid.volunteers;
      const wardList = ['Thanjavur W1', 'Nagapattinam W2', 'Chennai N3'];

      const sbt = SevakState.mintSBT({
        name: names[idx],
        skills: skillSets[idx],
        ward: wardList[Math.floor(Math.random() * wardList.length)],
        karmaPoints: Math.floor(Math.random() * 400) + 100,
        verifiedBy: 'Priya Sharma (District NGO Coordinator)'
      });

      showToast(`🏅 SBT Minted: ${sbt.name} — Token ID: ${sbt.tokenId}`, 'success');
      showTxNotification(`SBT Minted on IPFS — ${sbt.tokenId}`);

      btn.disabled = false;
      btn.innerHTML = '+ Mint SBT';
    });
  }

  function onSBTMinted(sbt) {
    renderSBTs();
    updateTreasuryDisplay();
  }

  function renderSBTs() {
    const container = document.getElementById('sbtList');
    if (!container) return;

    const sbts = SevakState.getState().karmadao.sbtRegistry;
    if (!sbts.length) {
      container.innerHTML = '<div class="feed-empty sm"><i class="fas fa-certificate"></i><p>No SBTs minted</p></div>';
      return;
    }

    container.innerHTML = sbts.slice(0, 10).map(sbt => `
      <div class="sbt-card">
        <div class="sbt-icon"><i class="fas fa-id-badge"></i></div>
        <div class="sbt-info">
          <div class="sbt-name">${sbt.name}</div>
          <div class="sbt-skill">${sbt.skills.slice(0, 2).join(' · ')}</div>
          <div class="sbt-karma">⭐ ${sbt.karmaPoints} KarmaPoints</div>
          <div class="sbt-hash">${sbt.tokenId}</div>
        </div>
        <div style="text-align:right;font-size:11px;color:var(--text-muted)">
          ${sbt.ward}<br/><span style="color:var(--stable)">✓ IPFS</span>
        </div>
      </div>
    `).join('');
  }

  // ═══════════════════════════════════════════════
  // TREASURY DISPLAY
  // ═══════════════════════════════════════════════
  function updateTreasuryDisplay() {
    const state = SevakState.getState().karmadao;
    const treasury = state.treasury;
    const stats = state.stats;

    document.getElementById('treasuryTotal').textContent = `₹${treasury.total.toLocaleString()}`;
    document.getElementById('treasuryPct').textContent = `${treasury.percentage}% deployed`;
    const fill = document.getElementById('treasuryFill');
    if (fill) fill.style.width = `${treasury.percentage}%`;

    document.getElementById('ts-proposals').textContent = stats.activeProposals;
    document.getElementById('ts-funded').textContent = stats.fundedThisMonth;
    document.getElementById('ts-karma').textContent = stats.totalKarmaPoints.toLocaleString();
    document.getElementById('ts-sbts').textContent = stats.sbtsMinted;

    updateProposalSelector();
  }

  // ═══════════════════════════════════════════════
  // UTILS
  // ═══════════════════════════════════════════════
  function clearUI() {
    renderProposals();
    renderSBTs();
    updateTreasuryDisplay();
    updateProposalSelector();
  }

  function getTimeLeft(endsAt) {
    const diff = endsAt - Date.now();
    if (diff < 0) return 'Ended';
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    return `${days}d ${hours}h left`;
  }

  function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  return { init, showProposalModal, renderProposals, updateTreasuryDisplay };
})();
