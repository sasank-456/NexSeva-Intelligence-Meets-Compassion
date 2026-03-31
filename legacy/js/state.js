/**
 * SevakOS Global State Manager
 * Redux-like pattern using vanilla JS + EventEmitter
 * Single source of truth for all 4 layers
 */

const SevakState = (() => {
  'use strict';

  // ═══════════════════════════════════════════════
  // INITIAL STATE
  // ═══════════════════════════════════════════════
  const _initialState = {
    // System
    system: {
      initialized: false,
      lastUpdate: null,
      pollingInterval: null,
      version: '2.0.0'
    },

    // Layer 1: FieldMind
    fieldmind: {
      reports: [],           // Array of CrisisReport objects
      currentDraft: null,    // Draft report being built
      processingQueue: [],   // Reports awaiting NeedPulse
      voiceRecording: false,
      selectedReport: null,
      stats: {
        total: 0,
        critical: 0,
        submitted_today: 0
      }
    },

    // Layer 2: NeedPulse
    needpulse: {
      prioritizedQueue: [],  // Ranked CrisisReport array
      externalSignals: {
        weather: { level: 'moderate', desc: 'Cyclone warning issued', delta: 0.15 },
        social: { level: 'low', desc: '234 flood mentions (TN pincodes)', delta: 0.05 },
        resource: { level: 'high', desc: 'Food kits 40% depleted', delta: 0.20 },
        volunteer: { level: 'moderate', desc: '23 of 67 available', delta: 0.10 }
      },
      lastAnalyzed: null,
      analyzing: false,
      stats: {
        total: 0,
        critical: 0,
        avgScore: 0,
        signalBoost: 0
      }
    },

    // Layer 3: CrisisGrid
    crisisgrid: {
      incidents: [],         // Active incidents on map
      volunteers: [],        // Deployed volunteers
      alerts: [],            // System alerts
      mapLayer: 'current',   // 'current' | 'forecast' | 'volunteers'
      selectedIncident: null,
      stats: {
        criticalZones: 0,
        peopleAtRisk: 0,
        resourcesDeployed: 0,
        volunteersActive: 0
      }
    },

    // Layer 4: KarmaDAO
    karmadao: {
      proposals: [],         // Funding proposals
      sbtRegistry: [],       // Volunteer SBT credentials
      treasury: {
        total: 0,
        deployed: 0,
        percentage: 0
      },
      wallet: {
        connected: false,
        address: null,
        karmaBalance: 0
      },
      stats: {
        activeProposals: 0,
        fundedThisMonth: 0,
        totalKarmaPoints: 0,
        sbtsMinted: 0
      }
    },

    // Trust Ledger — immutable log
    trustLedger: {
      chain: [],             // Array of TrustBlock objects
      blockCount: 0,
      txCount: 0,
      lastHash: null,
      integrity: true
    },

    // Dashboard aggregates
    dashboard: {
      feedItems: [],         // Live event feed
      wardData: [],          // Ward severity for chart
      needDistribution: {},  // Need type counts
      surgeForecast: [],     // 48h forecast data
      totalFunded: 0,
      totalAffected: 0,
      activeVolunteers: 0,
      activeWards: 0
    }
  };

  // Deep clone initial state
  let _state = JSON.parse(JSON.stringify(_initialState));

  // Event listeners registry
  const _listeners = {};

  // ═══════════════════════════════════════════════
  // EVENT SYSTEM
  // ═══════════════════════════════════════════════
  function on(event, callback) {
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(callback);
    return () => off(event, callback); // Returns unsubscribe function
  }

  function off(event, callback) {
    if (_listeners[event]) {
      _listeners[event] = _listeners[event].filter(cb => cb !== callback);
    }
  }

  function emit(event, data) {
    if (_listeners[event]) {
      _listeners[event].forEach(cb => {
        try { cb(data); } catch (e) { console.error(`SevakState event error [${event}]:`, e); }
      });
    }
    // Also emit wildcard
    if (_listeners['*']) {
      _listeners['*'].forEach(cb => {
        try { cb({ event, data }); } catch (e) {}
      });
    }
    // Dispatch DOM event for cross-module communication
    document.dispatchEvent(new CustomEvent(`sevakos:${event}`, { detail: data }));
  }

  // ═══════════════════════════════════════════════
  // STATE ACCESSORS
  // ═══════════════════════════════════════════════
  function getState() {
    return _state;
  }

  function get(path) {
    return path.split('.').reduce((obj, key) => obj?.[key], _state);
  }

  // ═══════════════════════════════════════════════
  // FIELD MIND ACTIONS
  // ═══════════════════════════════════════════════
  function addReport(report) {
    if (!report || !report.id) {
      console.error('SevakState: Invalid report — missing id');
      return null;
    }

    // Ensure report has required fields
    const enriched = {
      ...report,
      timestamp: report.timestamp || Date.now(),
      layer: 'FieldMind',
      processed: false
    };

    _state.fieldmind.reports.unshift(enriched);
    _state.fieldmind.processingQueue.push(enriched);
    _state.fieldmind.stats.total = _state.fieldmind.reports.length;
    _state.fieldmind.stats.critical = _state.fieldmind.reports.filter(r => r.severity === 'critical').length;

    // Update last update time
    _state.system.lastUpdate = Date.now();

    emit('fieldmind:report-added', enriched);
    emit('system:updated', { source: 'fieldmind', report: enriched });

    // Auto-feed to NeedPulse
    setTimeout(() => processWithNeedPulse(enriched), 800);

    return enriched;
  }

  function selectReport(reportId) {
    const report = _state.fieldmind.reports.find(r => r.id === reportId);
    _state.fieldmind.selectedReport = report || null;
    emit('fieldmind:report-selected', report);
    return report;
  }

  // ═══════════════════════════════════════════════
  // NEED PULSE ACTIONS
  // ═══════════════════════════════════════════════
  function processWithNeedPulse(report) {
    _state.needpulse.analyzing = true;
    emit('needpulse:analyzing', report);

    // Simulate AI analysis delay
    setTimeout(() => {
      const scored = NeedPulseEngine.score(report, _state.needpulse.externalSignals);

      // Check if already in queue
      const existing = _state.needpulse.prioritizedQueue.findIndex(r => r.id === report.id);
      if (existing >= 0) {
        _state.needpulse.prioritizedQueue[existing] = scored;
      } else {
        _state.needpulse.prioritizedQueue.push(scored);
      }

      // Re-sort by surge score descending
      _state.needpulse.prioritizedQueue.sort((a, b) => b.surgeScore - a.surgeScore);

      // Recalculate stats
      const queue = _state.needpulse.prioritizedQueue;
      _state.needpulse.stats.total = queue.length;
      _state.needpulse.stats.critical = queue.filter(r => r.priorityLevel === 'critical').length;
      _state.needpulse.stats.avgScore = queue.length
        ? (queue.reduce((s, r) => s + r.surgeScore, 0) / queue.length).toFixed(2)
        : 0;

      _state.needpulse.analyzing = false;
      _state.needpulse.lastAnalyzed = Date.now();
      report.processed = true;

      emit('needpulse:scored', scored);
      emit('needpulse:queue-updated', _state.needpulse.prioritizedQueue);

      // Feed to CrisisGrid
      setTimeout(() => updateCrisisGrid(scored), 600);

      // Trust Ledger entry
      TrustLedger.log({
        type: 'REPORT_SUBMITTED',
        actor: report.reporter || 'Field Worker',
        details: `${report.crisisType} — ${report.ward}`,
        amount: null,
        data: { reportId: report.id, score: scored.surgeScore }
      });

    }, 600 + Math.random() * 800);
  }

  function reanalyze() {
    const reports = [..._state.needpulse.prioritizedQueue];
    _state.needpulse.prioritizedQueue = [];
    reports.forEach(r => processWithNeedPulse(r));
  }

  // ═══════════════════════════════════════════════
  // CRISIS GRID ACTIONS
  // ═══════════════════════════════════════════════
  function updateCrisisGrid(scoredReport) {
    const incident = {
      id: scoredReport.id,
      title: `${scoredReport.crisisType?.replace(/_/g, ' ').toUpperCase() || 'CRISIS'} — ${scoredReport.ward}`,
      ward: scoredReport.ward,
      severity: scoredReport.priorityLevel,
      score: scoredReport.surgeScore,
      affected: scoredReport.affectedFamilies * 3.5,
      needs: scoredReport.needs || [],
      coords: scoredReport.coords || generateRandomCoords(),
      timestamp: Date.now(),
      reportId: scoredReport.id
    };

    const existing = _state.crisisgrid.incidents.findIndex(i => i.id === incident.id);
    if (existing >= 0) {
      _state.crisisgrid.incidents[existing] = incident;
    } else {
      _state.crisisgrid.incidents.unshift(incident);
    }

    // Sort by score
    _state.crisisgrid.incidents.sort((a, b) => b.score - a.score);

    // Update stats
    _state.crisisgrid.stats.criticalZones = _state.crisisgrid.incidents.filter(i => i.severity === 'critical').length;
    _state.crisisgrid.stats.peopleAtRisk = Math.round(_state.crisisgrid.incidents.reduce((s, i) => s + i.affected, 0));

    // Generate alert if critical
    if (incident.severity === 'critical' || incident.severity === 'high') {
      addAlert(`🔴 ${incident.title} — Surge Score: ${incident.score.toFixed(0)}`, incident.severity);
    }

    emit('crisisgrid:incident-added', incident);
    emit('crisisgrid:updated', _state.crisisgrid);
    updateDashboard();
  }

  function addAlert(message, level = 'moderate') {
    const alert = {
      id: generateId(),
      message,
      level,
      timestamp: Date.now()
    };
    _state.crisisgrid.alerts.unshift(alert);
    if (_state.crisisgrid.alerts.length > 20) _state.crisisgrid.alerts.pop();
    emit('crisisgrid:alert', alert);
  }

  function deployVolunteer(volunteerData) {
    const vol = {
      id: generateId(),
      ...volunteerData,
      deployedAt: Date.now(),
      status: 'active'
    };
    _state.crisisgrid.volunteers.unshift(vol);
    _state.crisisgrid.stats.volunteersActive = _state.crisisgrid.volunteers.filter(v => v.status === 'active').length;

    emit('crisisgrid:volunteer-deployed', vol);

    TrustLedger.log({
      type: 'VOLUNTEER_DEPLOYED',
      actor: vol.name,
      details: `Deployed to ${vol.ward || 'field'}`,
      amount: null,
      data: { volunteerId: vol.id }
    });

    return vol;
  }

  // ═══════════════════════════════════════════════
  // KARMA DAO ACTIONS
  // ═══════════════════════════════════════════════
  function createProposal(incidentOrReport) {
    const proposal = {
      id: generateId(),
      title: `Relief Fund: ${incidentOrReport.ward}`,
      description: `AI-generated funding proposal for ${incidentOrReport.crisisType || 'crisis'} relief in ${incidentOrReport.ward}. ${incidentOrReport.affectedFamilies || Math.round(incidentOrReport.affected / 3.5)} families require immediate assistance.`,
      requestedAmount: calculateRequestedAmount(incidentOrReport),
      raisedAmount: 0,
      votes: { for: 0, against: 0, total: 0 },
      status: 'active',
      createdAt: Date.now(),
      endsAt: Date.now() + (7 * 24 * 60 * 60 * 1000),
      crisisType: incidentOrReport.crisisType,
      ward: incidentOrReport.ward,
      severity: incidentOrReport.severity || incidentOrReport.priorityLevel,
      beneficiary: `NGO-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
      contributors: []
    };

    _state.karmadao.proposals.unshift(proposal);
    _state.karmadao.stats.activeProposals = _state.karmadao.proposals.filter(p => p.status === 'active').length;

    emit('karmadao:proposal-created', proposal);

    TrustLedger.log({
      type: 'PROPOSAL_CREATED',
      actor: 'NeedPulse AI',
      details: proposal.title,
      amount: proposal.requestedAmount,
      data: { proposalId: proposal.id }
    });

    return proposal;
  }

  function contributeKarma(proposalId, amount, contributor) {
    const proposal = _state.karmadao.proposals.find(p => p.id === proposalId);
    if (!proposal) return null;

    proposal.raisedAmount += amount;
    proposal.votes.for += Math.floor(amount / 100) + 1;
    proposal.votes.total += Math.floor(amount / 100) + 1;
    proposal.contributors.push({ contributor, amount, timestamp: Date.now() });

    // Update treasury
    _state.karmadao.treasury.total += amount;
    _state.karmadao.treasury.deployed = _state.karmadao.proposals
      .filter(p => p.status === 'funded')
      .reduce((s, p) => s + p.raisedAmount, 0);
    _state.karmadao.treasury.percentage = Math.round(
      (_state.karmadao.treasury.deployed / Math.max(_state.karmadao.treasury.total, 1)) * 100
    );

    // Update wallet
    if (_state.karmadao.wallet.karmaBalance >= amount) {
      _state.karmadao.wallet.karmaBalance -= amount;
    }

    // Check if funded
    if (proposal.raisedAmount >= proposal.requestedAmount) {
      proposal.status = 'funded';
      fundProposal(proposal);
    }

    _state.dashboard.totalFunded = _state.karmadao.treasury.total;
    emit('karmadao:contribution', { proposal, amount, contributor });
    emit('karmadao:updated', _state.karmadao);

    TrustLedger.log({
      type: 'KARMA_CONTRIBUTED',
      actor: contributor || 'Anonymous',
      details: `Contributed to: ${proposal.title}`,
      amount,
      data: { proposalId, contributed: amount }
    });

    return proposal;
  }

  function fundProposal(proposal) {
    proposal.status = 'funded';
    _state.karmadao.stats.fundedThisMonth++;

    TrustLedger.log({
      type: 'PROPOSAL_FUNDED',
      actor: 'Polygon Smart Contract',
      details: `Auto-disbursed to ${proposal.beneficiary}`,
      amount: proposal.raisedAmount,
      data: { proposalId: proposal.id, beneficiary: proposal.beneficiary }
    });

    emit('karmadao:proposal-funded', proposal);
  }

  function mintSBT(volunteerData) {
    const sbt = {
      id: generateId(),
      tokenId: `SBT-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      name: volunteerData.name,
      skills: volunteerData.skills || ['Field Relief', 'Coordination'],
      karmaPoints: volunteerData.karmaPoints || Math.floor(Math.random() * 500) + 100,
      ipfsHash: `Qm${generateHash(16)}`,
      ward: volunteerData.ward,
      mintedAt: Date.now(),
      verifiedBy: volunteerData.verifiedBy || 'Priya Sharma (NGO Coordinator)'
    };

    _state.karmadao.sbtRegistry.unshift(sbt);
    _state.karmadao.stats.sbtsMinted++;
    _state.karmadao.stats.totalKarmaPoints += sbt.karmaPoints;

    emit('karmadao:sbt-minted', sbt);

    TrustLedger.log({
      type: 'SBT_MINTED',
      actor: sbt.name,
      details: `Skills: ${sbt.skills.join(', ')}`,
      amount: null,
      data: { tokenId: sbt.tokenId, ipfsHash: sbt.ipfsHash }
    });

    return sbt;
  }

  function connectWallet() {
    // Simulated wallet connection (Polygon / MetaMask simulation)
    const mockAddr = `0x${generateHash(40)}`;
    _state.karmadao.wallet = {
      connected: true,
      address: `${mockAddr.substring(0, 6)}...${mockAddr.substring(38)}`,
      karmaBalance: Math.floor(Math.random() * 5000) + 1000
    };

    emit('karmadao:wallet-connected', _state.karmadao.wallet);
    return _state.karmadao.wallet;
  }

  // ═══════════════════════════════════════════════
  // DASHBOARD AGGREGATOR
  // ═══════════════════════════════════════════════
  function updateDashboard() {
    const incidents = _state.crisisgrid.incidents;
    const reports = _state.fieldmind.reports;

    // Ward severity data for chart
    const wardMap = {};
    incidents.forEach(inc => {
      const ward = inc.ward || 'Unknown';
      if (!wardMap[ward]) wardMap[ward] = { score: 0, count: 0 };
      wardMap[ward].score = Math.max(wardMap[ward].score, inc.score);
      wardMap[ward].count++;
    });
    _state.dashboard.wardData = Object.entries(wardMap)
      .map(([ward, data]) => ({ ward, score: data.score, count: data.count }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    // Need distribution
    const needCounts = {};
    reports.forEach(r => {
      (r.needs || []).forEach(need => {
        needCounts[need] = (needCounts[need] || 0) + 1;
      });
    });
    _state.dashboard.needDistribution = needCounts;

    // Totals
    _state.dashboard.totalAffected = Math.round(incidents.reduce((s, i) => s + i.affected, 0));
    _state.dashboard.activeWards = Object.keys(wardMap).length;
    _state.dashboard.activeVolunteers = _state.crisisgrid.volunteers.filter(v => v.status === 'active').length;
    _state.dashboard.totalFunded = _state.karmadao.treasury.total;

    emit('dashboard:updated', _state.dashboard);
  }

  function addFeedItem(item) {
    const feedItem = {
      id: generateId(),
      timestamp: Date.now(),
      ...item
    };
    _state.dashboard.feedItems.unshift(feedItem);
    if (_state.dashboard.feedItems.length > 50) _state.dashboard.feedItems.pop();
    emit('dashboard:feed-item', feedItem);
    return feedItem;
  }

  // ═══════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════
  function generateId() {
    return `sev-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  function generateHash(length) {
    const chars = '0123456789abcdef';
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  function generateRandomCoords() {
    // Tamil Nadu bounding box
    return {
      lat: 8.0 + Math.random() * 5.5,
      lng: 76.9 + Math.random() * 3.2
    };
  }

  function calculateRequestedAmount(incident) {
    const families = incident.affectedFamilies || Math.round((incident.affected || 100) / 3.5);
    const basePerFamily = 800;
    const severityMultiplier = {
      critical: 2.5, high: 1.8, moderate: 1.2, low: 1.0
    }[incident.severity || incident.priorityLevel] || 1;
    return Math.round(families * basePerFamily * severityMultiplier / 100) * 100;
  }

  function reset() {
    _state = JSON.parse(JSON.stringify(_initialState));
    emit('system:reset', {});
  }

  // ═══════════════════════════════════════════════
  // PUBLIC API
  // ═══════════════════════════════════════════════
  return {
    // State access
    getState,
    get,

    // Event system
    on,
    off,
    emit,

    // FieldMind
    addReport,
    selectReport,

    // NeedPulse
    reanalyze,

    // CrisisGrid
    addAlert,
    deployVolunteer,

    // KarmaDAO
    createProposal,
    contributeKarma,
    mintSBT,
    connectWallet,

    // Dashboard
    addFeedItem,
    updateDashboard,

    // Utils
    generateId,
    generateHash,
    generateRandomCoords,
    calculateRequestedAmount,
    reset
  };
})();


// ═══════════════════════════════════════════════
// NEED PULSE SCORING ENGINE
// ═══════════════════════════════════════════════
const NeedPulseEngine = {
  /**
   * Score formula:
   * S = (U × 0.40) + (P × 0.30) + (R × 0.20) + (V × 0.10) + Δweather + Δsocial
   * All inputs normalized to 0–100 scale
   */
  score(report, signals) {
    const U = this.calculateUrgency(report);
    const P = this.calculatePopulationScore(report);
    const R = this.calculateResourceScarcity(report, signals);
    const V = this.calculateVolunteerGap(signals);

    const base = (U * 0.40) + (P * 0.30) + (R * 0.20) + (V * 0.10);

    const weatherDelta = (signals?.weather?.delta || 0) * 100;
    const socialDelta = (signals?.social?.delta || 0) * 100;

    const surgeScore = Math.min(100, base + weatherDelta + socialDelta);

    return {
      ...report,
      scores: { urgency: U, population: P, resourceScarcity: R, volunteerGap: V },
      weatherDelta,
      socialDelta,
      surgeScore: parseFloat(surgeScore.toFixed(1)),
      priorityLevel: this.getPriorityLevel(surgeScore),
      analyzedAt: Date.now()
    };
  },

  calculateUrgency(report) {
    const severityMap = { critical: 95, high: 75, moderate: 50, low: 25 };
    const crisisMultiplier = {
      flood: 1.0, cyclone: 1.1, medical: 1.0, fire: 1.05,
      displacement: 0.85, drought: 0.7, food_shortage: 0.8, infrastructure: 0.75
    };
    const base = severityMap[report.severity] || 50;
    const mult = crisisMultiplier[report.crisisType] || 0.9;
    return Math.min(100, base * mult);
  },

  calculatePopulationScore(report) {
    const families = parseInt(report.affectedFamilies) || 10;
    const individuals = families * 3.5;
    // Log scale normalized to 100 at 10,000 individuals
    return Math.min(100, (Math.log10(Math.max(individuals, 1)) / Math.log10(10000)) * 100);
  },

  calculateResourceScarcity(report, signals) {
    const resourceLevel = { high: 80, moderate: 55, low: 30 };
    const base = resourceLevel[signals?.resource?.level] || 50;
    // Bonus for critical needs
    const criticalNeeds = ['rescue', 'medical', 'evacuation'];
    const hasCritical = (report.needs || []).some(n => criticalNeeds.includes(n));
    return Math.min(100, base + (hasCritical ? 20 : 0));
  },

  calculateVolunteerGap(signals) {
    const volLevel = { high: 80, moderate: 55, low: 30 };
    return volLevel[signals?.volunteer?.level] || 50;
  },

  getPriorityLevel(score) {
    if (score >= 75) return 'critical';
    if (score >= 55) return 'high';
    if (score >= 35) return 'moderate';
    return 'low';
  }
};
