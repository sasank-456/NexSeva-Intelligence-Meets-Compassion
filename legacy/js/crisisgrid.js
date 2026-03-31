/**
 * SevakOS CrisisGrid Module
 * Layer 3: Real-time Command View
 * Canvas-based ward visualization + incident management
 */

const CrisisGridUI = (() => {
  'use strict';

  let canvas, ctx;
  let gridData = [];
  let currentLayer = 'current';
  let animFrame = null;
  let hoveredCell = null;
  let selectedIncident = null;

  // Grid configuration
  const GRID_COLS = 8;
  const GRID_ROWS = 6;
  const WARDS = [
    'Thanjavur W1', 'Nagapattinam W2', 'Chennai N3', 'Madurai W4',
    'Trichy W5', 'Salem W6', 'Tirunelveli W7', 'Coimbatore W8',
    'Cuddalore W9', 'Villupuram W10', 'Puducherry W11', 'Vellore W12',
    'Erode W13', 'Tiruppur W14', 'Dindigul W15', 'Kancheepuram W16',
    'Kanyakumari W17', 'Ramanathapuram W18', 'Sivaganga W19', 'Theni W20',
    'Thoothukudi W21', 'Krishnagiri W22', 'Namakkal W23', 'Perambalur W24',
    'Ariyalur W25', 'Karur W26', 'Tiruvarur W27', 'Nilgiris W28',
    'Dharmapuri W29', 'Kallakurichi W30', 'Ranipet W31', 'Tenkasi W32',
    'Tirupattur W33', 'Virudhunagar W34', 'Tirupathur W35', 'Chengalpattu W36',
    'Chennai S37', 'Chennai E38', 'Thiruvallur W39', 'Madurai E40',
    'Trichy N41', 'Coimbatore E42', 'Salem S43', 'Vellore S44',
    'Thanjavur E45', 'Nagapattinam S46', 'Trichy S47', 'Cuddalore S48'
  ];

  function init() {
    canvas = document.getElementById('gridCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    bindMapControls();
    bindCanvasInteraction();
    bindDeployVolunteer();

    // Subscribe to state
    SevakState.on('crisisgrid:incident-added', onIncidentAdded);
    SevakState.on('crisisgrid:updated', onGridUpdated);
    SevakState.on('crisisgrid:alert', onAlert);
    SevakState.on('crisisgrid:volunteer-deployed', onVolunteerDeployed);
    SevakState.on('system:reset', clearUI);

    buildGridData();
    startAnimation();
    renderIncidentsList();
    renderVolunteersList();
    renderAlertsList();

    console.log('[CrisisGrid] Initialized');
  }

  // ═══════════════════════════════════════════════
  // CANVAS SETUP
  // ═══════════════════════════════════════════════
  function resizeCanvas() {
    if (!canvas) return;
    const container = canvas.parentElement;
    canvas.width = container.offsetWidth;
    canvas.height = 500;
  }

  // ═══════════════════════════════════════════════
  // GRID DATA BUILD
  // ═══════════════════════════════════════════════
  function buildGridData() {
    const incidents = SevakState.getState().crisisgrid.incidents;
    const incidentMap = {};
    incidents.forEach(inc => {
      incidentMap[inc.ward] = inc;
    });

    gridData = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        const ward = WARDS[idx] || `Ward ${idx + 1}`;
        const incident = incidentMap[ward];
        gridData.push({
          row: r, col: c,
          ward,
          incident,
          severity: incident?.severity || 'stable',
          score: incident?.score || 0,
          affected: incident?.affected || 0,
          phase: Math.random() * Math.PI * 2,
          pulsePhase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  // ═══════════════════════════════════════════════
  // CANVAS RENDERING
  // ═══════════════════════════════════════════════
  function startAnimation() {
    const tick = () => {
      if (canvas && ctx) {
        drawGrid();
      }
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
  }

  function drawGrid() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, w, h);

    const cellW = (w - 40) / GRID_COLS;
    const cellH = (h - 40) / GRID_ROWS;
    const offsetX = 20;
    const offsetY = 20;
    const t = Date.now() * 0.001;

    gridData.forEach((cell, idx) => {
      const x = offsetX + cell.col * cellW;
      const y = offsetY + cell.row * cellH;
      const cx = x + cellW / 2;
      const cy = y + cellH / 2;

      const severity = currentLayer === 'forecast' ? getForecastSeverity(cell) : cell.severity;
      const colors = getSeverityRGB(severity, cell.score);

      // Cell background
      const alpha = cell.incident ? 0.6 + Math.sin(t * 2 + cell.pulsePhase) * 0.15 : 0.15;
      ctx.fillStyle = `rgba(${colors.r}, ${colors.g}, ${colors.b}, ${alpha})`;
      ctx.beginPath();
      roundRect(ctx, x + 2, y + 2, cellW - 4, cellH - 4, 6);
      ctx.fill();

      // Border
      const borderAlpha = cell.incident ? 0.6 : 0.2;
      ctx.strokeStyle = `rgba(${colors.r}, ${colors.g}, ${colors.b}, ${borderAlpha})`;
      ctx.lineWidth = cell.incident ? 1.5 : 0.5;
      ctx.beginPath();
      roundRect(ctx, x + 2, y + 2, cellW - 4, cellH - 4, 6);
      ctx.stroke();

      // Hovered highlight
      if (hoveredCell === idx) {
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        roundRect(ctx, x + 1, y + 1, cellW - 2, cellH - 2, 6);
        ctx.stroke();
      }

      // Critical pulse ring
      if (severity === 'critical' && cell.incident) {
        const ring = Math.abs(Math.sin(t * 3 + cell.pulsePhase));
        ctx.strokeStyle = `rgba(255, 71, 87, ${ring * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, (Math.min(cellW, cellH) / 2 - 2) + ring * 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Score indicator (if incident exists)
      if (cell.incident) {
        ctx.fillStyle = `rgba(${colors.r}, ${colors.g}, ${colors.b}, 0.9)`;
        ctx.font = `bold ${Math.min(cellW * 0.28, 14)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(cell.score), cx, cy - 6);
      }

      // Ward label
      ctx.fillStyle = cell.incident ? 'rgba(230, 237, 243, 0.9)' : 'rgba(139, 148, 158, 0.6)';
      ctx.font = `${Math.min(cellW * 0.18, 9)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = cell.ward.replace(/ W\d+/, '').replace(/ [NSEW]\d+/, '');
      ctx.fillText(label.substring(0, 8), cx, cell.incident ? cy + 8 : cy);

      // Volunteer layer dots
      if (currentLayer === 'volunteers') {
        const vols = SevakState.getState().crisisgrid.volunteers.filter(v => v.ward === cell.ward);
        if (vols.length) {
          ctx.fillStyle = 'rgba(46, 213, 115, 0.9)';
          ctx.beginPath();
          ctx.arc(x + cellW - 10, y + 8, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(46, 213, 115, 0.9)';
          ctx.font = '8px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(vols.length, x + cellW - 5, y + 8);
        }
      }
    });

    // Draw connection lines between critical incidents
    drawDataFlowLines(t, offsetX, offsetY, cellW, cellH);

    // Map layer label
    ctx.fillStyle = 'rgba(0, 212, 255, 0.6)';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      currentLayer === 'current' ? '📍 Current Reality' :
      currentLayer === 'forecast' ? '🔮 48-Hour Forecast' : '👤 Volunteer Layer',
      offsetX + 4, offsetY + 4
    );
  }

  function drawDataFlowLines(t, offsetX, offsetY, cellW, cellH) {
    const criticalCells = gridData.filter(c => c.severity === 'critical' || c.severity === 'high');
    if (criticalCells.length < 2) return;

    for (let i = 0; i < Math.min(criticalCells.length - 1, 3); i++) {
      const a = criticalCells[i];
      const b = criticalCells[i + 1];
      const x1 = offsetX + a.col * cellW + cellW / 2;
      const y1 = offsetY + a.row * cellH + cellH / 2;
      const x2 = offsetX + b.col * cellW + cellW / 2;
      const y2 = offsetY + b.row * cellH + cellH / 2;

      const alpha = 0.08 + Math.sin(t + i) * 0.04;
      ctx.strokeStyle = `rgba(255, 71, 87, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated pulse dot
      const progress = (t * 0.3 + i * 0.3) % 1;
      const px = x1 + (x2 - x1) * progress;
      const py = y1 + (y2 - y1) * progress;
      ctx.fillStyle = 'rgba(255, 71, 87, 0.8)';
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getSeverityRGB(severity, score) {
    switch (severity) {
      case 'critical': return { r: 255, g: 71, b: 87 };
      case 'high': return { r: 255, g: 107, b: 53 };
      case 'moderate': return { r: 255, g: 165, b: 2 };
      case 'stable': default: return { r: 46, g: 213, b: 115 };
    }
  }

  function getForecastSeverity(cell) {
    // Simulate forecast by slightly elevating severity
    const levels = ['stable', 'moderate', 'high', 'critical'];
    const idx = levels.indexOf(cell.severity);
    if (Math.random() < 0.3 && idx < 3) return levels[idx + 1];
    return cell.severity;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ═══════════════════════════════════════════════
  // CANVAS INTERACTION
  // ═══════════════════════════════════════════════
  function bindCanvasInteraction() {
    if (!canvas) return;

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cell = getCellAtPos(mx, my);
      hoveredCell = cell;

      // Tooltip
      const tooltip = document.getElementById('mapTooltip');
      if (tooltip && cell !== null && gridData[cell]) {
        const gd = gridData[cell];
        if (gd.incident) {
          tooltip.style.display = 'block';
          tooltip.style.left = (e.clientX - canvas.getBoundingClientRect().left + 12) + 'px';
          tooltip.style.top = (e.clientY - canvas.getBoundingClientRect().top - 10) + 'px';
          tooltip.innerHTML = `
            <div style="font-weight:700;color:var(--text-primary);margin-bottom:6px">${gd.ward}</div>
            <div style="color:${getSeverityColor(gd.severity)};font-weight:600">${gd.severity.toUpperCase()} — Score: ${Math.round(gd.score)}</div>
            <div style="color:var(--text-muted);font-size:11px;margin-top:4px">
              👨‍👩‍👧‍👦 ${Math.round(gd.affected)} people at risk<br/>
              ${(gd.incident?.needs || []).map(n => `• ${n}`).join('<br/>')}
            </div>
          `;
        } else {
          tooltip.style.display = 'block';
          tooltip.innerHTML = `<div style="color:var(--text-muted)">${gd.ward}<br/><small>No active incidents</small></div>`;
        }
      } else if (tooltip) {
        tooltip.style.display = 'none';
      }
    });

    canvas.addEventListener('mouseleave', () => {
      hoveredCell = null;
      const tooltip = document.getElementById('mapTooltip');
      if (tooltip) tooltip.style.display = 'none';
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cell = getCellAtPos(e.clientX - rect.left, e.clientY - rect.top);
      if (cell !== null && gridData[cell]?.incident) {
        selectedIncident = gridData[cell].incident;
        SevakState.getState().crisisgrid.selectedIncident = selectedIncident;
        showIncidentDetail(selectedIncident);
        SevakState.emit('crisisgrid:incident-selected', selectedIncident);
      }
    });
  }

  function getCellAtPos(mx, my) {
    const w = canvas.width;
    const h = canvas.height;
    const cellW = (w - 40) / GRID_COLS;
    const cellH = (h - 40) / GRID_ROWS;
    const col = Math.floor((mx - 20) / cellW);
    const row = Math.floor((my - 20) / cellH);
    if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
      return row * GRID_COLS + col;
    }
    return null;
  }

  function showIncidentDetail(incident) {
    // Create and show a quick detail panel
    showToast(`📍 ${incident.title} — Score: ${Math.round(incident.score)} | Click "Fund" to create DAO proposal`, 'info');

    // Optionally auto-create proposal for critical
    if (incident.severity === 'critical' || incident.severity === 'high') {
      const createBtn = document.createElement('button');
    }
  }

  // ═══════════════════════════════════════════════
  // MAP CONTROLS
  // ═══════════════════════════════════════════════
  function bindMapControls() {
    document.querySelectorAll('.map-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.map-toggle').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentLayer = btn.dataset.mapLayer;
        buildGridData(); // Rebuild with new layer
      });
    });
  }

  // ═══════════════════════════════════════════════
  // STATE EVENT HANDLERS
  // ═══════════════════════════════════════════════
  function onIncidentAdded(incident) {
    // Update the grid cell for this ward
    const cellIdx = gridData.findIndex(c => c.ward === incident.ward);
    if (cellIdx >= 0) {
      gridData[cellIdx].incident = incident;
      gridData[cellIdx].severity = incident.severity;
      gridData[cellIdx].score = incident.score;
      gridData[cellIdx].affected = incident.affected;
    }
    renderIncidentsList();
    updateMapStats();
  }

  function onGridUpdated(state) {
    buildGridData();
    renderIncidentsList();
    renderVolunteersList();
    updateMapStats();
  }

  function onAlert(alert) {
    renderAlertsList();
    const countEl = document.getElementById('alertCount');
    if (countEl) {
      const count = SevakState.getState().crisisgrid.alerts.length;
      countEl.textContent = count;
    }
  }

  function onVolunteerDeployed(vol) {
    renderVolunteersList();
    updateMapStats();
  }

  // ═══════════════════════════════════════════════
  // SIDEPANELS
  // ═══════════════════════════════════════════════
  function renderIncidentsList() {
    const container = document.getElementById('incidentsList');
    if (!container) return;

    const incidents = SevakState.getState().crisisgrid.incidents.slice(0, 10);
    const countEl = document.getElementById('incidentCount');
    if (countEl) countEl.textContent = incidents.length;

    if (!incidents.length) {
      container.innerHTML = '<div class="feed-empty sm"><i class="fas fa-shield-alt"></i><p>No active incidents</p></div>';
      return;
    }

    container.innerHTML = incidents.map(inc => `
      <div class="incident-item" data-id="${inc.id}">
        <div class="incident-sev ${inc.severity}"></div>
        <div class="incident-info">
          <div class="incident-title">${getCrisisEmoji(inc.crisisType || '')} ${inc.ward}</div>
          <div class="incident-meta">👥 ${Math.round(inc.affected)} at risk · ${timeAgo(inc.timestamp)}</div>
        </div>
        <div class="incident-score">${Math.round(inc.score)}</div>
      </div>
    `).join('');

    // Click to create proposal
    container.querySelectorAll('.incident-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        const inc = incidents.find(i => i.id === id);
        if (inc) {
          SevakState.createProposal(inc);
          showToast(`DAO proposal created for ${inc.ward}`, 'success');
        }
      });
    });
  }

  function renderVolunteersList() {
    const container = document.getElementById('volunteersList');
    if (!container) return;

    const volunteers = SevakState.getState().crisisgrid.volunteers.slice(0, 8);
    if (!volunteers.length) {
      container.innerHTML = '<div class="feed-empty sm"><p>No deployments</p></div>';
      return;
    }

    container.innerHTML = volunteers.map(v => `
      <div class="volunteer-item">
        <div class="vol-avatar">${v.name?.[0] || 'V'}</div>
        <div class="vol-info">
          <div class="vol-name">${v.name || 'Volunteer'}</div>
          <div class="vol-status">${v.ward || 'Field'} · ${v.status}</div>
        </div>
        <div class="vol-karma">⭐ ${v.karmaPoints || 0}</div>
      </div>
    `).join('');
  }

  function renderAlertsList() {
    const container = document.getElementById('alertsList');
    if (!container) return;

    const alerts = SevakState.getState().crisisgrid.alerts.slice(0, 5);
    if (!alerts.length) {
      container.innerHTML = '<div class="feed-empty sm"><p>All clear</p></div>';
      return;
    }

    container.innerHTML = alerts.map(a => `
      <div class="alert-item">
        <i class="fas fa-exclamation-triangle"></i>
        <span>${a.message}</span>
      </div>
    `).join('');
  }

  function updateMapStats() {
    const stats = SevakState.getState().crisisgrid.stats;
    document.getElementById('ms-critical').textContent = stats.criticalZones || 0;
    document.getElementById('ms-affected').textContent = (stats.peopleAtRisk || 0).toLocaleString();
    document.getElementById('ms-resources').textContent = stats.resourcesDeployed || 0;
    document.getElementById('ms-volunteers').textContent = stats.volunteersActive || 0;
  }

  // ═══════════════════════════════════════════════
  // DEPLOY VOLUNTEER
  // ═══════════════════════════════════════════════
  function bindDeployVolunteer() {
    const btn = document.getElementById('deployVolBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const names = ['Ramesh Kumar', 'Priya Nair', 'Arjun Singh', 'Deepa Menon', 'Vijay Rajan'];
      const skills = [['Rescue', 'Medical'], ['Logistics', 'Coordination'], ['First Aid', 'Shelter'], ['Counseling', 'Food Distribution'], ['Engineering', 'Infrastructure']];
      const idx = Math.floor(Math.random() * names.length);
      const incidents = SevakState.getState().crisisgrid.incidents;
      const ward = incidents[Math.floor(Math.random() * Math.max(incidents.length, 1))]?.ward || 'Field';

      SevakState.deployVolunteer({
        name: names[idx],
        skills: skills[idx],
        ward,
        karmaPoints: Math.floor(Math.random() * 300) + 50
      });
      showToast(`${names[idx]} deployed to ${ward}`, 'success');
    });
  }

  // ═══════════════════════════════════════════════
  // CLEANUP
  // ═══════════════════════════════════════════════
  function clearUI() {
    buildGridData();
    renderIncidentsList();
    renderVolunteersList();
    renderAlertsList();
    updateMapStats();
  }

  return { init, buildGridData, updateMapStats };
})();
