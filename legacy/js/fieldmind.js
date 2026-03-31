/**
 * SevakOS FieldMind Module
 * Layer 1: Multi-modal input handler (Text / Voice / Image)
 * Structures raw field data into standardized CrisisReport JSON
 */

const FieldMindUI = (() => {
  'use strict';

  let voiceRecording = false;
  let voiceTimeout = null;
  let selectedNeeds = new Set();

  // ═══════════════════════════════════════════════
  // INITIALIZATION
  // ═══════════════════════════════════════════════
  function init() {
    bindInputModeToggle();
    bindNeedsTags();
    bindSubmitReport();
    bindVoiceRecorder();
    bindImageUpload();
    bindPushToNeedPulse();
    bindReportsList();

    // Subscribe to state updates
    SevakState.on('fieldmind:report-added', onReportAdded);
    SevakState.on('system:reset', clearUI);

    renderReportsList();
    console.log('[FieldMind] Initialized');
  }

  // ═══════════════════════════════════════════════
  // INPUT MODE TOGGLE
  // ═══════════════════════════════════════════════
  function bindInputModeToggle() {
    const modeBtns = document.querySelectorAll('.mode-btn');
    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        switchMode(mode);
      });
    });
  }

  function switchMode(mode) {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.input-mode').forEach(m => m.classList.remove('active'));

    const activeBtn = document.querySelector(`.mode-btn[data-mode="${mode}"]`);
    const activeMode = document.getElementById(`mode-${mode}`);
    if (activeBtn) activeBtn.classList.add('active');
    if (activeMode) activeMode.style.display = 'flex';
  }

  // ═══════════════════════════════════════════════
  // NEEDS TAGS
  // ═══════════════════════════════════════════════
  function bindNeedsTags() {
    const tags = document.querySelectorAll('.need-tag');
    tags.forEach(tag => {
      tag.addEventListener('click', () => {
        const need = tag.dataset.need;
        if (selectedNeeds.has(need)) {
          selectedNeeds.delete(need);
          tag.classList.remove('selected');
        } else {
          selectedNeeds.add(need);
          tag.classList.add('selected');
        }
      });
    });
  }

  // ═══════════════════════════════════════════════
  // SUBMIT REPORT (TEXT MODE)
  // ═══════════════════════════════════════════════
  function bindSubmitReport() {
    const btn = document.getElementById('submitReportBtn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
      const report = collectFormData();
      if (!validateReport(report)) return;

      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Processing…';

      try {
        await submitReport(report);
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Crisis Report';
      }
    });
  }

  function collectFormData() {
    return {
      reporter: document.getElementById('fm-reporter')?.value?.trim(),
      ward: document.getElementById('fm-ward')?.value?.trim(),
      affectedFamilies: parseInt(document.getElementById('fm-families')?.value) || 0,
      crisisType: document.getElementById('fm-crisis-type')?.value,
      needs: Array.from(selectedNeeds),
      notes: document.getElementById('fm-notes')?.value?.trim(),
      severity: document.getElementById('fm-severity')?.value || 'moderate',
      location: document.getElementById('fm-location')?.value?.trim(),
      inputMode: 'text'
    };
  }

  function validateReport(report) {
    if (!report.ward) {
      showToast('Please enter the ward/location', 'warning');
      document.getElementById('fm-ward')?.focus();
      return false;
    }
    if (!report.crisisType) {
      showToast('Please select a crisis type', 'warning');
      document.getElementById('fm-crisis-type')?.focus();
      return false;
    }
    if (!report.affectedFamilies || report.affectedFamilies < 1) {
      showToast('Please enter the number of affected families', 'warning');
      document.getElementById('fm-families')?.focus();
      return false;
    }
    return true;
  }

  // ═══════════════════════════════════════════════
  // CORE: BUILD CRISIS REPORT JSON
  // ═══════════════════════════════════════════════
  async function submitReport(rawData) {
    // Geocode location
    let coords = rawData.coords;
    if (!coords) {
      if (rawData.location) {
        coords = await APIGateway.ExternalAPIs.geocode(rawData.location);
      } else {
        coords = SevakState.generateRandomCoords();
      }
    }

    // Build standardized CrisisReport JSON
    const crisisReport = buildCrisisReportJSON({
      ...rawData,
      coords
    });

    // Show JSON output
    displayJSON(crisisReport);

    // Enable push button
    const pushBtn = document.getElementById('pushToNeedPulse');
    if (pushBtn) {
      pushBtn.disabled = false;
      pushBtn.dataset.reportId = crisisReport.id;
    }

    // Route through API Gateway → triggers NeedPulse → CrisisGrid → KarmaDAO
    await APIGateway.execute('fieldmind.submit', crisisReport);

    // Clear form
    clearForm();

    showToast(`✅ Crisis Report ${crisisReport.id.substring(0, 12)}… submitted`, 'success');

    return crisisReport;
  }

  function buildCrisisReportJSON(rawData) {
    const id = SevakState.generateId();
    return {
      // ── METADATA ──
      id,
      schemaVersion: '2.0',
      layer: 'FieldMind',
      source: rawData.inputMode || 'text',
      timestamp: Date.now(),
      timestampISO: new Date().toISOString(),
      offline: false,
      syncStatus: 'synced',

      // ── REPORTER ──
      reporter: rawData.reporter || 'Anonymous Field Worker',
      reporterRole: 'ASHA Worker / Field Volunteer',
      language: rawData.language || 'en',

      // ── LOCATION ──
      ward: rawData.ward || 'Unknown Ward',
      landmark: rawData.location || '',
      coords: rawData.coords || SevakState.generateRandomCoords(),
      district: extractDistrict(rawData.ward),
      state: 'Tamil Nadu',

      // ── CRISIS DATA ──
      crisisType: rawData.crisisType || 'unknown',
      severity: rawData.severity || 'moderate',
      affectedFamilies: parseInt(rawData.affectedFamilies) || 1,
      affectedIndividuals: Math.round((parseInt(rawData.affectedFamilies) || 1) * 3.5),
      needs: rawData.needs || [],
      notes: rawData.notes || '',
      transcript: rawData.transcript || null,

      // ── AI EXTRACTION ──
      aiExtracted: rawData.aiExtracted || false,
      extractionModel: rawData.extractionModel || null,
      confidence: rawData.confidence || 1.0,

      // ── STATUS ──
      status: 'active',
      processed: false,
      priorityLevel: null,   // Set by NeedPulse
      surgeScore: null,       // Set by NeedPulse

      // ── GOVERNANCE ──
      proposalId: null,       // Set by KarmaDAO
      funded: false
    };
  }

  function extractDistrict(ward) {
    if (!ward) return 'Unknown';
    const districts = ['Thanjavur', 'Chennai', 'Madurai', 'Coimbatore', 'Salem', 'Tiruchirappalli', 'Tirunelveli', 'Nagapattinam'];
    // Try to extract from ward string
    for (const d of districts) {
      if (ward.toLowerCase().includes(d.toLowerCase())) return d;
    }
    return districts[Math.floor(Math.random() * districts.length)];
  }

  // ═══════════════════════════════════════════════
  // JSON DISPLAY
  // ═══════════════════════════════════════════════
  function displayJSON(report) {
    const output = document.getElementById('jsonOutput');
    if (!output) return;

    // Syntax highlighted JSON
    const jsonStr = JSON.stringify(report, null, 2);
    output.textContent = jsonStr;

    // Animate
    const display = document.getElementById('jsonDisplay');
    if (display) {
      display.style.borderColor = 'var(--accent)';
      setTimeout(() => { display.style.borderColor = ''; }, 2000);
    }
  }

  // ═══════════════════════════════════════════════
  // VOICE RECORDER
  // ═══════════════════════════════════════════════
  function bindVoiceRecorder() {
    const voiceBtn = document.getElementById('voiceBtn');
    if (!voiceBtn) return;

    voiceBtn.addEventListener('click', toggleVoiceRecording);

    const retryBtn = document.getElementById('voiceRetryBtn');
    if (retryBtn) retryBtn.addEventListener('click', () => {
      document.getElementById('voiceTranscript').style.display = 'none';
      document.getElementById('voiceHint').style.display = 'block';
    });

    const submitBtn = document.getElementById('voiceSubmitBtn');
    if (submitBtn) submitBtn.addEventListener('click', async () => {
      const transcript = document.getElementById('transcriptText')?.textContent;
      if (!transcript) return;
      await submitReport({
        reporter: 'Voice Reporter',
        ward: 'Voice-reported Location',
        affectedFamilies: extractFamilyCount(transcript),
        crisisType: extractCrisisType(transcript),
        needs: extractNeeds(transcript),
        severity: 'high',
        notes: transcript,
        transcript,
        inputMode: 'voice',
        language: getSelectedLanguage()
      });
    });

    // Language chips
    document.querySelectorAll('.lang-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.lang-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });
  }

  async function toggleVoiceRecording() {
    const btn = document.getElementById('voiceBtn');
    const icon = document.getElementById('voiceIcon');
    const visual = document.getElementById('voiceVisual');
    const hint = document.getElementById('voiceHint');

    if (!voiceRecording) {
      // Start recording
      voiceRecording = true;
      btn.classList.add('recording');
      visual.classList.add('recording');
      if (icon) icon.className = 'fas fa-stop';
      if (hint) hint.textContent = 'Recording… Tap to stop';

      // Simulate 3s recording then auto-transcribe
      voiceTimeout = setTimeout(() => stopVoiceRecording(), 3000);
    } else {
      clearTimeout(voiceTimeout);
      await stopVoiceRecording();
    }
  }

  async function stopVoiceRecording() {
    voiceRecording = false;
    const btn = document.getElementById('voiceBtn');
    const icon = document.getElementById('voiceIcon');
    const visual = document.getElementById('voiceVisual');
    const hint = document.getElementById('voiceHint');
    const transcriptDiv = document.getElementById('voiceTranscript');
    const transcriptText = document.getElementById('transcriptText');

    btn?.classList.remove('recording');
    visual?.classList.remove('recording');
    if (icon) icon.className = 'fas fa-microphone';
    if (hint) hint.innerHTML = '<span class="spinner"></span> Transcribing with Sarvam AI…';

    try {
      const lang = getSelectedLanguage();
      const result = await APIGateway.ExternalAPIs.sarvamSTT(null, lang);

      if (transcriptText) transcriptText.textContent = result.transcript;
      if (transcriptDiv) transcriptDiv.style.display = 'block';
      if (hint) hint.style.display = 'none';

      showToast(`✅ Transcribed (${Math.round(result.confidence * 100)}% confidence)`, 'success');
    } catch (e) {
      if (hint) hint.textContent = 'Transcription failed. Tap to retry.';
      showToast('Voice transcription failed', 'error');
    }
  }

  function getSelectedLanguage() {
    const active = document.querySelector('.lang-chip.active');
    return active ? active.textContent.toLowerCase() : 'tamil';
  }

  // NLP helpers for voice
  function extractFamilyCount(text) {
    const match = text.match(/(\d+)\s*(குடும்ப|परिवार|కుటుంబ|families|family)/i);
    return match ? parseInt(match[1]) : Math.floor(Math.random() * 50) + 10;
  }

  function extractCrisisType(text) {
    const types = { வெள்ளம்: 'flood', flood: 'flood', சுழல்காற்று: 'cyclone', cyclone: 'cyclone', बाढ़: 'flood', चक्रवात: 'cyclone', వరద: 'flood' };
    for (const [key, val] of Object.entries(types)) {
      if (text.includes(key)) return val;
    }
    return 'flood';
  }

  function extractNeeds(text) {
    const needMap = { உணவு: 'food', தண்ணீர்: 'water', தங்குமிட: 'shelter', food: 'food', water: 'water', shelter: 'shelter', medical: 'medical', भोजन: 'food', पानी: 'water' };
    const found = [];
    for (const [key, val] of Object.entries(needMap)) {
      if (text.includes(key) && !found.includes(val)) found.push(val);
    }
    return found.length ? found : ['food', 'shelter'];
  }

  // ═══════════════════════════════════════════════
  // IMAGE UPLOAD
  // ═══════════════════════════════════════════════
  function bindImageUpload() {
    const zone = document.getElementById('imageDropZone');
    const input = document.getElementById('imageInput');
    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());

    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer?.files?.[0];
      if (file) processImageFile(file);
    });

    input.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) processImageFile(file);
    });
  }

  async function processImageFile(file) {
    const preview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const aiResult = document.getElementById('imageAIResult');
    const zone = document.getElementById('imageDropZone');

    if (zone) zone.style.display = 'none';
    if (preview) preview.style.display = 'flex';

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (previewImg) previewImg.src = e.target.result;
    };
    reader.readAsDataURL(file);

    // Claude extraction
    if (aiResult) {
      aiResult.innerHTML = '<div class="ai-processing"><span class="spinner"></span> Claude AI analyzing image…</div>';
    }

    try {
      const extracted = await APIGateway.ExternalAPIs.claudeExtract(file);

      if (aiResult) {
        aiResult.innerHTML = `
          <div class="feed-item success" style="margin:0">
            <div class="feed-icon"><i class="fas fa-check-circle" style="color:var(--stable)"></i></div>
            <div class="feed-content">
              <div class="feed-title">Claude AI Extraction Complete</div>
              <div class="feed-desc">
                Type: <strong>${extracted.crisisType}</strong> · 
                Families: <strong>${extracted.affectedFamilies}</strong> · 
                Severity: <strong>${extracted.severity}</strong><br/>
                Needs: ${extracted.needs.join(', ')}<br/>
                <small style="color:var(--text-muted)">Confidence: ${Math.round(extracted.confidence * 100)}% · Model: ${extracted.model}</small>
              </div>
            </div>
          </div>
          <button class="btn-primary sm" id="submitImageReport" style="margin-top:10px;width:100%">
            <i class="fas fa-paper-plane"></i> Submit This Report
          </button>
        `;

        document.getElementById('submitImageReport')?.addEventListener('click', async () => {
          await submitReport({
            reporter: 'Image Upload',
            ward: 'Image-detected Location',
            ...extracted,
            inputMode: 'image',
            aiExtracted: true,
            extractionModel: extracted.model
          });
          // Reset
          if (zone) zone.style.display = 'flex';
          if (preview) preview.style.display = 'none';
          document.getElementById('imageInput').value = '';
        });
      }
    } catch (e) {
      if (aiResult) aiResult.innerHTML = '<p style="color:var(--critical)">AI extraction failed</p>';
    }
  }

  // ═══════════════════════════════════════════════
  // PUSH TO NEEDPULSE BUTTON
  // ═══════════════════════════════════════════════
  function bindPushToNeedPulse() {
    const btn = document.getElementById('pushToNeedPulse');
    if (!btn) return;
    btn.addEventListener('click', () => {
      showToast('Report is already in the NeedPulse pipeline!', 'info');
      // Navigate to NeedPulse view
      setTimeout(() => switchView('needpulse'), 800);
    });
  }

  // ═══════════════════════════════════════════════
  // REPORTS LIST
  // ═══════════════════════════════════════════════
  function bindReportsList() {
    document.getElementById('reportsList')?.addEventListener('click', (e) => {
      const item = e.target.closest('.report-item');
      if (item) {
        const id = item.dataset.id;
        const report = SevakState.getState().fieldmind.reports.find(r => r.id === id);
        if (report) displayJSON(report);
      }
    });
  }

  function onReportAdded(report) {
    renderReportsList();
    updateReportCount();
  }

  function renderReportsList() {
    const container = document.getElementById('reportsList');
    if (!container) return;

    const reports = SevakState.getState().fieldmind.reports;
    if (!reports.length) {
      container.innerHTML = '<div class="feed-empty"><i class="fas fa-clipboard-list"></i><p>No reports submitted yet</p></div>';
      return;
    }

    container.innerHTML = reports.slice(0, 20).map(r => `
      <div class="report-item ${r.severity}" data-id="${r.id}">
        <div class="report-icon">${getCrisisEmoji(r.crisisType)}</div>
        <div class="report-info">
          <div class="report-title">${r.ward} — ${r.crisisType?.replace(/_/g, ' ').toUpperCase()}</div>
          <div class="report-meta">
            <span>👤 ${r.reporter}</span>
            <span>👨‍👩‍👧‍👦 ${r.affectedFamilies} families</span>
            <span>🕐 ${timeAgo(r.timestamp)}</span>
            ${r.processed ? '<span style="color:var(--stable)">✓ Analyzed</span>' : '<span style="color:var(--moderate)">⏳ Queued</span>'}
          </div>
        </div>
        <div class="report-score" style="font-size:13px;color:${getSeverityColor(r.severity)}">${r.severity?.toUpperCase()}</div>
      </div>
    `).join('');
  }

  function updateReportCount() {
    const count = SevakState.getState().fieldmind.reports.length;
    const el = document.getElementById('reportCount');
    if (el) el.textContent = `${count} report${count !== 1 ? 's' : ''}`;
  }

  // ═══════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════
  function clearForm() {
    ['fm-reporter', 'fm-ward', 'fm-families', 'fm-notes', 'fm-location'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const typeEl = document.getElementById('fm-crisis-type');
    if (typeEl) typeEl.value = '';
    const sevEl = document.getElementById('fm-severity');
    if (sevEl) sevEl.value = 'moderate';
    selectedNeeds.clear();
    document.querySelectorAll('.need-tag').forEach(t => t.classList.remove('selected'));
  }

  function clearUI() {
    clearForm();
    const jsonOutput = document.getElementById('jsonOutput');
    if (jsonOutput) jsonOutput.textContent = '{"status": "awaiting_input"}';
    renderReportsList();
    updateReportCount();
  }

  return { init, buildCrisisReportJSON, displayJSON, submitReport };
})();

// ── Helpers ──
function getCrisisEmoji(type) {
  const map = { flood: '🌊', cyclone: '🌀', drought: '☀️', fire: '🔥', medical: '🏥', displacement: '🏚️', food_shortage: '🍚', infrastructure: '🏗️' };
  return map[type] || '⚠️';
}

function getSeverityColor(level) {
  const map = { critical: 'var(--critical)', high: 'var(--high)', moderate: 'var(--moderate)', low: 'var(--stable)' };
  return map[level] || 'var(--text-secondary)';
}

function timeAgo(timestamp) {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}
