/**
 * SevakOS NeedPulse Module
 * Layer 2: AI Prioritization Engine
 * Ranks crisis reports by urgency, population, resource scarcity
 */

const NeedPulseUI = (() => {
  'use strict';

  let currentFilter = 'all';
  let currentSort = 'score';

  function init() {
    bindFilterButtons();
    bindSortControl();
    bindReanalyz();
    bindGenerateBtn();
    bindSignalRefresh();

    // Subscribe to state
    SevakState.on('needpulse:queue-updated', onQueueUpdated);
    SevakState.on('needpulse:scored', onReportScored);
    SevakState.on('signals:updated', updateSignalDisplay);
    SevakState.on('system:reset', clearUI);

    renderQueue();
    updateStats();
    initSignalDisplay();
    console.log('[NeedPulse] Initialized');
  }

  // ═══════════════════════════════════════════════
  // BINDINGS
  // ═══════════════════════════════════════════════
  function bindFilterButtons() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderQueue();
      });
    });
  }

  function bindSortControl() {
    const sort = document.getElementById('npSort');
    if (sort) sort.addEventListener('change', (e) => {
      currentSort = e.target.value;
      renderQueue();
    });
  }

  function bindReanalyz() {
    const btn = document.getElementById('reanalyzBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Re-analyzing…';
      SevakState.reanalyze();
      await delay(1500);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sync"></i> Re-Analyze';
      showToast('NeedPulse re-analysis complete', 'success');
    });
  }

  function bindGenerateBtn() {
    const btn = document.getElementById('npGenerateBtn');
    if (btn) btn.addEventListener('click', () => {
      if (typeof MockGenerator !== 'undefined') {
        MockGenerator.generate(5);
      }
    });
  }

  function bindSignalRefresh() {
    const btn = document.getElementById('refreshSignals');
    if (btn) btn.addEventListener('click', async () => {
      btn.innerHTML = '<span class="spinner"></span>';
      await refreshSignals();
      btn.innerHTML = '<i class="fas fa-sync"></i> Refresh';
    });
  }

  // ═══════════════════════════════════════════════
  // QUEUE RENDERING
  // ═══════════════════════════════════════════════
  function onQueueUpdated(queue) {
    renderQueue();
    updateStats();
  }

  function onReportScored(report) {
    // Flash the queue
    const container = document.getElementById('priorityQueue');
    if (container) {
      container.style.borderColor = 'var(--accent)';
      setTimeout(() => { container.style.borderColor = ''; }, 800);
    }
  }

  function getFilteredSortedQueue() {
    let queue = [...(SevakState.getState().needpulse.prioritizedQueue || [])];

    // Filter
    if (currentFilter !== 'all') {
      queue = queue.filter(r => r.priorityLevel === currentFilter);
    }

    // Sort
    switch (currentSort) {
      case 'score':
        queue.sort((a, b) => b.surgeScore - a.surgeScore);
        break;
      case 'affected':
        queue.sort((a, b) => (b.affectedFamilies || 0) - (a.affectedFamilies || 0));
        break;
      case 'time':
        queue.sort((a, b) => b.timestamp - a.timestamp);
        break;
      case 'type':
        queue.sort((a, b) => (a.crisisType || '').localeCompare(b.crisisType || ''));
        break;
    }

    return queue;
  }

  function renderQueue() {
    const container = document.getElementById('priorityQueue');
    if (!container) return;

    const queue = getFilteredSortedQueue();

    if (!queue.length) {
      container.innerHTML = `
        <div class="feed-empty large">
          <i class="fas fa-brain"></i>
          <p>No crisis reports in the pipeline${currentFilter !== 'all' ? ` (filter: ${currentFilter})` : ''}<br/>
          <small>Submit reports via FieldMind or generate demo data</small></p>
          <button class="btn-secondary" id="npGenerateBtn">
            <i class="fas fa-bolt"></i> Generate Demo Data
          </button>
        </div>
      `;
      bindGenerateBtn();
      return;
    }

    container.innerHTML = queue.map((report, idx) => renderPriorityCard(report, idx + 1)).join('');

    // Bind card actions
    container.querySelectorAll('.btn-create-proposal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const report = queue.find(r => r.id === id);
        if (report) {
          const proposal = SevakState.createProposal(report);
          showToast(`Proposal created: ${proposal.title}`, 'success');
          switchView('karmadao');
        }
      });
    });

    container.querySelectorAll('.btn-view-grid').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        switchView('crisisgrid');
      });
    });
  }

  function renderPriorityCard(report, rank) {
    const level = report.priorityLevel || 'moderate';
    const score = report.surgeScore || 0;
    const scores = report.scores || {};

    return `
      <div class="priority-card ${level}">
        <div class="priority-rank">#${rank}</div>

        <div class="priority-info">
          <div class="priority-title">
            ${getCrisisEmoji(report.crisisType)} ${report.ward} — ${report.crisisType?.replace(/_/g, ' ').toUpperCase() || 'CRISIS'}
          </div>
          <div class="priority-meta">
            <span><i class="fas fa-users"></i> ${report.affectedFamilies} families (~${Math.round(report.affectedFamilies * 3.5)} people)</span>
            <span><i class="fas fa-user"></i> ${report.reporter || 'Field Worker'}</span>
            <span><i class="fas fa-clock"></i> ${timeAgo(report.timestamp)}</span>
            ${report.analyzedAt ? `<span style="color:var(--stable)">✓ AI Analyzed</span>` : ''}
          </div>

          <!-- Score Breakdown Bars -->
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
            ${renderScoreBar('Urgency', scores.urgency || 0, level)}
            ${renderScoreBar('Population', scores.population || 0, level)}
            ${renderScoreBar('Resource Scarcity', scores.resourceScarcity || 0, level)}
            ${renderScoreBar('Volunteer Gap', scores.volunteerGap || 0, level)}
          </div>

          <div class="priority-tags">
            <span class="tag-small ${level}">${level.toUpperCase()}</span>
            ${(report.needs || []).map(n => `<span class="tag-small moderate">${n}</span>`).join('')}
            ${report.weatherDelta > 0 ? `<span class="tag-small critical">+${report.weatherDelta.toFixed(0)} Weather</span>` : ''}
            ${report.socialDelta > 0 ? `<span class="tag-small moderate">+${report.socialDelta.toFixed(0)} Social</span>` : ''}
          </div>
        </div>

        <div class="priority-score">
          <div class="score-circle ${level}">${Math.round(score)}</div>
          <div class="score-label">Surge Score</div>
        </div>

        <div class="priority-actions">
          <button class="btn-primary sm btn-create-proposal" data-id="${report.id}">
            <i class="fas fa-coins"></i> Fund
          </button>
          <button class="btn-secondary sm btn-view-grid">
            <i class="fas fa-map"></i> Grid
          </button>
        </div>
      </div>
    `;
  }

  function renderScoreBar(label, value, level) {
    return `
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:10px;color:var(--text-muted);width:100px;flex-shrink:0">${label}</span>
        <div class="progress-bar" style="flex:1">
          <div class="progress-fill ${level}" style="width:${Math.round(value)}%"></div>
        </div>
        <span style="font-size:10px;color:var(--text-muted);width:30px;text-align:right">${Math.round(value)}</span>
      </div>
    `;
  }

  // ═══════════════════════════════════════════════
  // STATS UPDATE
  // ═══════════════════════════════════════════════
  function updateStats() {
    const stats = SevakState.getState().needpulse.stats;
    const signals = SevakState.getState().needpulse.externalSignals;

    document.getElementById('np-total').textContent = stats.total;
    document.getElementById('np-critical').textContent = stats.critical;
    document.getElementById('np-avg-score').textContent = stats.avgScore;
    document.getElementById('np-signals').textContent = Object.keys(signals).length;
  }

  // ═══════════════════════════════════════════════
  // SIGNAL DISPLAY
  // ═══════════════════════════════════════════════
  function initSignalDisplay() {
    const signals = SevakState.getState().needpulse.externalSignals;
    updateSignalDisplay(signals);
  }

  async function refreshSignals() {
    try {
      const [weather, social] = await Promise.all([
        APIGateway.ExternalAPIs.getWeatherSignal(),
        APIGateway.ExternalAPIs.getSocialSignal()
      ]);
      SevakState.emit('signals:updated', { weather, social });
    } catch (e) {
      showToast('Failed to refresh signals', 'error');
    }
  }

  function updateSignalDisplay(signals) {
    const state = SevakState.getState().needpulse.externalSignals;
    const current = signals || state;

    if (current.weather) {
      document.getElementById('sig-weather').textContent = current.weather?.desc || current.weather?.alert || state.weather.desc;
      updateSignalSeverity('.signal-card.weather .signal-severity', current.weather?.level || state.weather.level);
    }
    if (current.social) {
      document.getElementById('sig-social').textContent = current.social?.desc || state.social.desc;
      updateSignalSeverity('.signal-card.social .signal-severity', current.social?.level || state.social.level);
    }

    const res = document.getElementById('sig-resource');
    const vol = document.getElementById('sig-volunteer');
    if (res) res.textContent = state.resource.desc;
    if (vol) vol.textContent = state.volunteer.desc;
  }

  function updateSignalSeverity(selector, level) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.className = `signal-severity ${level}`;
    el.textContent = level.toUpperCase().substring(0, 3);
  }

  // ═══════════════════════════════════════════════
  // UTILS
  // ═══════════════════════════════════════════════
  function clearUI() {
    currentFilter = 'all';
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.filter-btn[data-filter="all"]')?.classList.add('active');
    renderQueue();
    updateStats();
  }

  function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  return { init, renderQueue, updateStats };
})();
