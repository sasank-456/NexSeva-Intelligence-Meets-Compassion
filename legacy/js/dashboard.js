/**
 * SevakOS Dashboard Module
 * Real-time charts, feed, aggregated KPIs
 * Charts: Ward Severity (bar), Need Distribution (doughnut), Surge Forecast (line)
 */

const DashboardUI = (() => {
  'use strict';

  let wardChart = null;
  let needChart = null;
  let surgeChart = null;

  function init() {
    initCharts();
    bindChartControls();
    bindLedgerMiniNav();

    // Subscribe to state
    SevakState.on('dashboard:updated', onDashboardUpdated);
    SevakState.on('dashboard:feed-item', onFeedItem);
    SevakState.on('ledger:block-added', onLedgerBlock);
    SevakState.on('system:reset', clearUI);

    // Initial surge forecast
    generateSurgeForecast();

    console.log('[Dashboard] Initialized');
  }

  // ═══════════════════════════════════════════════
  // CHARTS INITIALIZATION
  // ═══════════════════════════════════════════════
  function initCharts() {
    // Default Chart.js theme
    Chart.defaults.color = '#8b949e';
    Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';
    Chart.defaults.font.family = 'Inter, sans-serif';

    initWardChart();
    initNeedChart();
    initSurgeChart();
  }

  function initWardChart() {
    const ctx = document.getElementById('wardChart')?.getContext('2d');
    if (!ctx) return;

    wardChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['No Data'],
        datasets: [{
          label: 'Surge Score',
          data: [0],
          backgroundColor: 'rgba(0, 212, 255, 0.3)',
          borderColor: 'rgba(0, 212, 255, 0.8)',
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#161b22',
            borderColor: 'rgba(0,212,255,0.3)',
            borderWidth: 1,
            callbacks: {
              label: (ctx) => ` Surge Score: ${ctx.raw}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxRotation: 45, font: { size: 10 } }
          },
          y: {
            min: 0, max: 100,
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { stepSize: 25 }
          }
        }
      }
    });
  }

  function initNeedChart() {
    const ctx = document.getElementById('needChart')?.getContext('2d');
    if (!ctx) return;

    needChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['No data'],
        datasets: [{
          data: [1],
          backgroundColor: ['rgba(139, 148, 158, 0.3)'],
          borderColor: ['rgba(139, 148, 158, 0.5)'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'right',
            labels: { font: { size: 11 }, padding: 12, boxWidth: 10 }
          },
          tooltip: {
            backgroundColor: '#161b22',
            borderColor: 'rgba(0,212,255,0.3)',
            borderWidth: 1
          }
        }
      }
    });
  }

  function initSurgeChart() {
    const ctx = document.getElementById('surgeChart')?.getContext('2d');
    if (!ctx) return;

    const hours = Array.from({ length: 48 }, (_, i) => {
      const h = new Date(Date.now() + i * 3600000);
      return `${h.getHours()}:00`;
    });

    surgeChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: hours,
        datasets: [
          {
            label: 'Critical',
            data: generateForecastData(0.3, 0.9),
            borderColor: 'rgba(255, 71, 87, 0.8)',
            backgroundColor: 'rgba(255, 71, 87, 0.05)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0
          },
          {
            label: 'Moderate',
            data: generateForecastData(0.2, 0.7),
            borderColor: 'rgba(255, 165, 2, 0.7)',
            backgroundColor: 'rgba(255, 165, 2, 0.05)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0
          },
          {
            label: 'Stable',
            data: generateForecastData(0.05, 0.3),
            borderColor: 'rgba(46, 213, 115, 0.6)',
            backgroundColor: 'rgba(46, 213, 115, 0.05)',
            borderWidth: 1.5,
            fill: true,
            tension: 0.4,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', labels: { font: { size: 11 }, padding: 16, boxWidth: 12 } },
          tooltip: {
            backgroundColor: '#161b22',
            borderColor: 'rgba(0,212,255,0.3)',
            borderWidth: 1
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 12, font: { size: 10 } }
          },
          y: {
            min: 0, max: 1,
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              stepSize: 0.25,
              callback: (v) => `${Math.round(v * 100)}%`
            }
          }
        }
      }
    });
  }

  function generateForecastData(base, peak) {
    return Array.from({ length: 48 }, (_, i) => {
      const trend = base + (peak - base) * Math.sin(i / 48 * Math.PI);
      return parseFloat((trend + (Math.random() - 0.5) * 0.1).toFixed(3));
    });
  }

  function generateSurgeForecast() {
    if (surgeChart) {
      surgeChart.data.datasets[0].data = generateForecastData(0.3, 0.9);
      surgeChart.data.datasets[1].data = generateForecastData(0.2, 0.7);
      surgeChart.data.datasets[2].data = generateForecastData(0.05, 0.3);
      surgeChart.update('none');
    }
  }

  // ═══════════════════════════════════════════════
  // CHART CONTROLS
  // ═══════════════════════════════════════════════
  function bindChartControls() {
    document.getElementById('chartFilter')?.addEventListener('change', (e) => {
      updateWardChart(e.target.value);
    });

    document.getElementById('refreshNeedChart')?.addEventListener('click', () => {
      updateNeedChart();
    });
  }

  function updateWardChart(filter = 'all') {
    if (!wardChart) return;
    let wardData = SevakState.getState().dashboard.wardData || [];

    if (filter === 'critical') wardData = wardData.filter(w => w.score >= 75);
    if (filter === 'top5') wardData = wardData.slice(0, 5);

    if (!wardData.length) {
      wardChart.data.labels = ['No Data'];
      wardChart.data.datasets[0].data = [0];
      wardChart.data.datasets[0].backgroundColor = ['rgba(139, 148, 158, 0.3)'];
      wardChart.data.datasets[0].borderColor = ['rgba(139, 148, 158, 0.5)'];
    } else {
      wardChart.data.labels = wardData.map(w => w.ward.replace(/ W\d+/, '').replace(/ [NSEW]\d+/, ''));
      wardChart.data.datasets[0].data = wardData.map(w => Math.round(w.score));
      wardChart.data.datasets[0].backgroundColor = wardData.map(w => getSeverityRGBA(w.score, 0.35));
      wardChart.data.datasets[0].borderColor = wardData.map(w => getSeverityRGBA(w.score, 0.9));
    }
    wardChart.update();
  }

  function updateNeedChart() {
    if (!needChart) return;
    const needDist = SevakState.getState().dashboard.needDistribution || {};
    const entries = Object.entries(needDist).sort((a, b) => b[1] - a[1]);

    if (!entries.length) return;

    const colors = [
      'rgba(0, 212, 255, 0.7)', 'rgba(255, 71, 87, 0.7)', 'rgba(255, 165, 2, 0.7)',
      'rgba(46, 213, 115, 0.7)', 'rgba(191, 0, 255, 0.7)', 'rgba(255, 107, 53, 0.7)',
      'rgba(100, 200, 255, 0.7)', 'rgba(255, 200, 100, 0.7)'
    ];

    needChart.data.labels = entries.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1));
    needChart.data.datasets[0].data = entries.map(([_, v]) => v);
    needChart.data.datasets[0].backgroundColor = entries.map((_, i) => colors[i % colors.length]);
    needChart.data.datasets[0].borderColor = entries.map((_, i) => colors[i % colors.length].replace('0.7', '1'));
    needChart.update();
  }

  function getSeverityRGBA(score, alpha) {
    if (score >= 75) return `rgba(255, 71, 87, ${alpha})`;
    if (score >= 55) return `rgba(255, 107, 53, ${alpha})`;
    if (score >= 35) return `rgba(255, 165, 2, ${alpha})`;
    return `rgba(46, 213, 115, ${alpha})`;
  }

  // ═══════════════════════════════════════════════
  // STATE HANDLERS
  // ═══════════════════════════════════════════════
  function onDashboardUpdated(data) {
    updateKPIs();
    updateWardChart(document.getElementById('chartFilter')?.value || 'all');
    updateNeedChart();
    updateHealthBar();
    updateTimestamp();
  }

  function updateKPIs() {
    const state = SevakState.getState();
    const grid = state.crisisgrid.stats;
    const dao = state.karmadao.treasury;

    // Critical reports
    const critical = state.needpulse.stats.critical;
    document.getElementById('kpiCritical').textContent = critical;
    document.getElementById('kpiCriticalTrend').textContent = critical > 0 ? `+${critical} active` : '—';

    // Affected population
    const affected = grid.peopleAtRisk || state.dashboard.totalAffected || 0;
    document.getElementById('kpiAffected').textContent = affected.toLocaleString();
    document.getElementById('kpiAffectedTrend').textContent = affected > 0 ? `Across ${state.dashboard.activeWards || 0} wards` : '—';

    // Funded
    document.getElementById('kpiFunded').textContent = `₹${dao.total.toLocaleString()}`;
    document.getElementById('kpiFundedTrend').textContent = dao.total > 0 ? `${dao.percentage}% deployed` : '—';

    // Volunteers
    const vols = grid.volunteersActive || 0;
    document.getElementById('kpiVolunteers').textContent = vols;
    document.getElementById('kpiVolunteerTrend').textContent = vols > 0 ? `${vols} in field` : '—';
  }

  function updateHealthBar() {
    const state = SevakState.getState();

    // FieldMind
    const fmCount = state.fieldmind.reports.length;
    updateHealthModule('fieldmind', fmCount > 0 ? 'active' : 'idle', `${fmCount} reports`);

    // NeedPulse
    const npCount = state.needpulse.prioritizedQueue.length;
    updateHealthModule('needpulse', npCount > 0 ? 'active' : 'idle', `${npCount} in queue`);

    // CrisisGrid
    const cgCount = state.crisisgrid.incidents.length;
    updateHealthModule('crisisgrid', cgCount > 0 ? (state.crisisgrid.stats.criticalZones > 0 ? 'critical' : 'warning') : 'idle',
      cgCount > 0 ? `${cgCount} incidents active` : 'No active crises');

    // KarmaDAO
    const total = state.karmadao.treasury.total;
    updateHealthModule('karmadao', total > 0 ? 'active' : 'idle', `Treasury: ₹${total.toLocaleString()}`);
  }

  function updateHealthModule(module, status, value) {
    document.getElementById(`hv-${module}`)?.setText
      ? null
      : (() => {
          const el = document.getElementById(`hv-${module}`);
          if (el) el.textContent = value;
        })();

    const el = document.getElementById(`hv-${module}`);
    if (el) el.textContent = value;

    const indicator = document.querySelector(`#health-${module} .health-indicator`);
    if (indicator) {
      indicator.className = `health-indicator ${status}`;
    }

    const icon = document.querySelector(`#health-${module} > i`);
    if (icon && status === 'active') icon.style.color = 'var(--accent)';
    else if (icon && status === 'critical') icon.style.color = 'var(--critical)';
    else if (icon) icon.style.color = '';
  }

  function updateTimestamp() {
    const el = document.getElementById('dashLastUpdate');
    if (el) el.textContent = `Last update: ${new Date().toLocaleTimeString('en-IN')}`;
  }

  // ═══════════════════════════════════════════════
  // LIVE FEED
  // ═══════════════════════════════════════════════
  function onFeedItem(item) {
    const container = document.getElementById('feedStream');
    if (!container) return;

    // Remove empty state
    const empty = container.querySelector('.feed-empty');
    if (empty) empty.remove();

    const el = document.createElement('div');
    el.className = `feed-item ${item.type || 'info'}`;
    el.innerHTML = `
      <div class="feed-icon"><i class="${item.icon || 'fas fa-circle'}"></i></div>
      <div class="feed-content">
        <div class="feed-title">${item.title || 'System Event'}</div>
        <div class="feed-desc">${item.desc || ''}${item.extra ? ` — <strong>${item.extra}</strong>` : ''}</div>
      </div>
      <div class="feed-time">${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
    `;

    container.insertBefore(el, container.firstChild);

    // Limit feed items
    while (container.children.length > 30) {
      container.removeChild(container.lastChild);
    }
  }

  // ═══════════════════════════════════════════════
  // TRUST LEDGER MINI
  // ═══════════════════════════════════════════════
  function onLedgerBlock(block) {
    updateLedgerMini();
    updateLedgerView();
    updateChainStats();
  }

  function updateLedgerMini() {
    const container = document.getElementById('ledgerMini');
    if (!container) return;

    const chain = SevakState.get('trustLedger.chain') || [];
    const recent = chain.slice(-8).reverse();

    if (!recent.length || (recent.length === 1 && recent[0].data?.type === 'GENESIS')) {
      container.innerHTML = '<div class="feed-empty"><i class="fas fa-cube"></i><p>No transactions yet</p></div>';
      return;
    }

    const realTx = recent.filter(b => b.data?.type !== 'GENESIS');
    container.innerHTML = realTx.map(block => {
      const tx = block.data;
      return `
        <div class="feed-item info" style="font-size:11px">
          <div class="feed-icon"><i class="fas fa-cube" style="color:var(--accent)"></i></div>
          <div class="feed-content">
            <div class="feed-title">#${block.index} — ${tx.type?.replace(/_/g, ' ')}</div>
            <div class="feed-desc">${tx.actor} · ${tx.details?.substring(0, 40)}${tx.amount ? ` · ₹${tx.amount.toLocaleString()}` : ''}</div>
          </div>
          <div class="feed-time">${new Date(block.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      `;
    }).join('');
  }

  function updateLedgerView() {
    const tbody = document.getElementById('ledgerTableBody');
    if (!tbody) return;

    const chain = SevakState.get('trustLedger.chain') || [];
    const filter = document.getElementById('ledgerTypeFilter')?.value || 'all';
    const search = document.getElementById('ledgerSearch')?.value?.toLowerCase() || '';

    let blocks = chain
      .filter(b => b.data?.type !== 'GENESIS')
      .reverse();

    if (filter !== 'all') blocks = blocks.filter(b => b.data?.type === filter);
    if (search) blocks = blocks.filter(b =>
      b.hash?.includes(search) ||
      b.data?.type?.toLowerCase().includes(search) ||
      b.data?.actor?.toLowerCase().includes(search) ||
      b.data?.details?.toLowerCase().includes(search)
    );

    if (!blocks.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-row"><i class="fas fa-cube"></i> No transactions recorded yet</td></tr>';
      return;
    }

    tbody.innerHTML = blocks.slice(0, 100).map(block => {
      const tx = block.data;
      return `
        <tr>
          <td style="color:var(--text-muted)">#${block.index}</td>
          <td class="tx-hash-cell" title="${block.hash}">${block.hash.substring(0, 10)}…</td>
          <td style="color:var(--text-secondary)">${new Date(block.timestamp).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
          <td><span class="tx-type-badge ${tx.type}">${tx.type?.replace(/_/g, ' ')}</span></td>
          <td style="color:var(--text-secondary)">${tx.actor || '—'}</td>
          <td style="color:var(--text-muted);max-width:200px;overflow:hidden;text-overflow:ellipsis">${tx.details || '—'}</td>
          <td style="color:var(--stable)">${tx.amount ? `₹${tx.amount.toLocaleString()}` : '—'}</td>
          <td><span class="tx-status confirmed"><i class="fas fa-check-circle"></i> CONFIRMED</span></td>
        </tr>
      `;
    }).join('');
  }

  function updateChainStats() {
    const ledger = SevakState.get('trustLedger') || {};
    document.getElementById('cs-blocks').textContent = ledger.blockCount || 0;
    document.getElementById('cs-txns').textContent = ledger.txCount || 0;
    const hash = ledger.lastHash || '—';
    document.getElementById('cs-hash').textContent = hash !== '—' ? `${hash.substring(0, 12)}…` : '—';
    document.getElementById('cs-integrity').textContent = ledger.integrity ? '✓ VALID' : '✗ TAMPERED';
    document.getElementById('cs-integrity').style.color = ledger.integrity ? 'var(--stable)' : 'var(--critical)';
  }

  // ═══════════════════════════════════════════════
  // LEDGER CONTROLS
  // ═══════════════════════════════════════════════
  function bindLedgerMiniNav() {
    document.querySelectorAll('[data-view="ledger"]').forEach(el => {
      el.addEventListener('click', () => switchView('ledger'));
    });

    document.getElementById('ledgerSearch')?.addEventListener('input', debounce(updateLedgerView, 300));
    document.getElementById('ledgerTypeFilter')?.addEventListener('change', updateLedgerView);
    document.getElementById('exportLedger')?.addEventListener('click', () => {
      const csv = TrustLedger.exportCSV();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sevakos_trust_ledger_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Trust Ledger exported as CSV', 'success');
    });
  }

  // ═══════════════════════════════════════════════
  // UTILS
  // ═══════════════════════════════════════════════
  function clearUI() {
    updateKPIs();
    updateHealthBar();
    updateLedgerMini();
    updateChainStats();
    updateWardChart();
    updateNeedChart();
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  }

  return {
    init,
    updateKPIs,
    updateLedgerMini,
    updateLedgerView,
    updateChainStats,
    generateSurgeForecast
  };
})();
