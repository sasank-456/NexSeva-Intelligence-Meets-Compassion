/**
 * SevakOS Application Bootstrap
 * Initializes all modules, binds navigation, system clock, toasts
 */

// ═══════════════════════════════════════════════
// GLOBAL HELPERS (available to all modules)
// ═══════════════════════════════════════════════
function switchView(viewName) {
  // Update views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  // Update pipeline nodes highlight
  document.querySelectorAll('.pipeline-node').forEach(n => n.classList.remove('active'));
  const pipelineNode = document.querySelector(`.pipeline-node[data-layer="${viewName}"]`);
  if (pipelineNode) pipelineNode.classList.add('active');

  // Scroll to main app
  if (viewName !== 'dashboard') {
    document.getElementById('appMain')?.scrollIntoView({ behavior: 'smooth' });
  }

  // Refresh ledger if switching to it
  if (viewName === 'ledger') {
    DashboardUI.updateLedgerView?.();
    DashboardUI.updateChainStats?.();
  }
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-110%)';
    toast.style.transition = '0.3s ease';
    setTimeout(() => toast.remove(), 320);
  }, 3500);
}

function showTxNotification(message, hash = null) {
  const notification = document.getElementById('txNotification');
  const hashEl = document.getElementById('txHash');
  if (!notification) return;

  const txHash = hash || `0x${SevakState.generateHash(40)}`;
  if (hashEl) hashEl.textContent = txHash.substring(0, 20) + '…';

  notification.querySelector('.tx-title').textContent = message;
  notification.style.display = 'flex';
  notification.style.animation = 'slideInRight 0.3s ease';

  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(110%)';
    notification.style.transition = '0.4s ease';
    setTimeout(() => {
      notification.style.display = 'none';
      notification.style.opacity = '';
      notification.style.transform = '';
    }, 420);
  }, 4000);
}

// ═══════════════════════════════════════════════
// MAIN APP INITIALIZATION
// ═══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  console.log('⚡ SevakOS v2.0 — Initializing Nervous System…');

  // 1. Initialize Trust Ledger (genesis block)
  TrustLedger.init();

  // 2. Initialize all UI modules
  DashboardUI.init();
  FieldMindUI.init();
  NeedPulseUI.init();
  CrisisGridUI.init();
  KarmaDAOUI.init();

  // 3. Start API Gateway polling
  APIGateway.startRealTimePolling(10000);

  // 4. Bind navigation
  bindNavigation();

  // 5. Bind hero buttons
  bindHeroButtons();

  // 6. Start system clock
  startSystemClock();

  // 7. Handle navbar scroll effect
  bindNavbarScroll();

  // 8. Start continuous simulation (light mode)
  setTimeout(() => MockGenerator.startContinuousSimulation(), 30000);

  // 9. Mark system as initialized
  SevakState.getState().system.initialized = true;
  SevakState.emit('system:initialized', { timestamp: Date.now() });

  // 10. Log system init to trust ledger
  TrustLedger.log({
    type: 'SYSTEM_INIT',
    actor: 'SevakOS v2.0',
    details: 'All 4 layers initialized — CortexX Global Hackathon 2026',
    amount: null,
    data: { version: '2.0.0', layers: ['FieldMind', 'NeedPulse', 'CrisisGrid', 'KarmaDAO'] }
  });

  console.log('✅ SevakOS initialized — 4 layers active');
  showToast('⚡ SevakOS Nervous System online — All 4 layers active', 'success');
});

// ═══════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════
function bindNavigation() {
  // Nav buttons
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      switchView(view);
    });
  });

  // Pipeline node clicks in hero
  document.querySelectorAll('.pipeline-node[data-layer]').forEach(node => {
    node.addEventListener('click', () => {
      const layer = node.dataset.layer;
      switchView(layer);
    });
  });

  // Hero buttons that switch views
  document.querySelectorAll('[data-view]').forEach(el => {
    if (!el.classList.contains('nav-btn') && !el.classList.contains('pipeline-node')) {
      el.addEventListener('click', (e) => {
        const view = el.dataset.view;
        if (view) {
          e.preventDefault();
          switchView(view);
        }
      });
    }
  });
}

// ═══════════════════════════════════════════════
// HERO BUTTONS
// ═══════════════════════════════════════════════
function bindHeroButtons() {
  // Main generate button
  document.getElementById('generateMockBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('generateMockBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Generating…';

    try {
      await MockGenerator.generate(8, 'normal');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-bolt"></i> Generate Live Demo Data';
    }
  });

  // Start field report button
  document.getElementById('heroStartBtn')?.addEventListener('click', () => {
    switchView('fieldmind');
    document.getElementById('appMain')?.scrollIntoView({ behavior: 'smooth' });
  });
}

// ═══════════════════════════════════════════════
// SYSTEM CLOCK
// ═══════════════════════════════════════════════
function startSystemClock() {
  function updateClock() {
    const el = document.getElementById('systemTime');
    if (el) {
      const now = new Date();
      const time = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Kolkata'
      });
      el.textContent = `${time} IST`;
    }
  }
  updateClock();
  setInterval(updateClock, 1000);
}

// ═══════════════════════════════════════════════
// NAVBAR SCROLL
// ═══════════════════════════════════════════════
function bindNavbarScroll() {
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (navbar) {
      if (window.scrollY > 80) navbar.classList.add('scrolled');
      else navbar.classList.remove('scrolled');
    }
  }, { passive: true });
}

// ═══════════════════════════════════════════════
// MASTER USER STORY KEYBOARD SHORTCUT
// ═══════════════════════════════════════════════
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Shift + D = Generate demo data
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
    e.preventDefault();
    MockGenerator.generate(8, 'fast');
  }

  // Ctrl/Cmd + Shift + S = Run master story
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
    e.preventDefault();
    MockGenerator.runMasterStory();
  }

  // Escape = close modals
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
  }
});

// ═══════════════════════════════════════════════
// PIPELINE STATUS ANIMATION
// ═══════════════════════════════════════════════
SevakState.on('fieldmind:report-added', () => {
  pulseNode('pipelineField', 'Processing…');
});

SevakState.on('needpulse:analyzing', () => {
  pulseNode('pipelineNeed', 'Scoring…');
});

SevakState.on('needpulse:scored', () => {
  pulseNode('pipelineNeed', 'Analyzed ✓');
  setTimeout(() => updateNodeStatus('pipelineNeed', 'Analyzing'), 2000);
});

SevakState.on('crisisgrid:incident-added', () => {
  pulseNode('pipelineGrid', 'Updated ✓');
  setTimeout(() => updateNodeStatus('pipelineGrid', 'Mapping'), 2000);
});

SevakState.on('karmadao:proposal-created', () => {
  pulseNode('pipelineDao', 'Proposed ✓');
  setTimeout(() => updateNodeStatus('pipelineDao', 'Funding'), 2000);
});

SevakState.on('karmadao:proposal-funded', () => {
  pulseNode('pipelineDao', 'FUNDED 🎉');
  setTimeout(() => updateNodeStatus('pipelineDao', 'Funding'), 3000);
});

function pulseNode(nodeId, message) {
  const el = document.getElementById(nodeId);
  if (!el) return;
  el.textContent = message;
  el.style.color = 'var(--accent)';
  el.style.background = 'var(--accent-dim)';
  setTimeout(() => {
    el.style.color = '';
    el.style.background = '';
  }, 2000);
}

function updateNodeStatus(nodeId, message) {
  const el = document.getElementById(nodeId);
  if (el) el.textContent = message;
}

// ═══════════════════════════════════════════════
// KEYBOARD SHORTCUT HINTS (on first load)
// ═══════════════════════════════════════════════
setTimeout(() => {
  if (!localStorage.getItem('sevakos_hints_shown')) {
    showToast('💡 Tip: Press Ctrl+Shift+D for fast demo data generation', 'info');
    localStorage.setItem('sevakos_hints_shown', '1');
  }
}, 3000);
