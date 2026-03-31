/**
 * SevakOS Mock Data Generator
 * Generates realistic demo data to showcase the Master User Story:
 * Lakshmi (FieldMind) → Priya (NeedPulse) → Arun (KarmaDAO) → Ramesh (SBT)
 */

const MockGenerator = (() => {
  'use strict';

  // ═══════════════════════════════════════════════
  // MOCK DATA POOLS
  // ═══════════════════════════════════════════════
  const CRISIS_REPORTS = [
    {
      reporter: 'Lakshmi Devi (ASHA Worker)',
      ward: 'Thanjavur W1',
      affectedFamilies: 47,
      crisisType: 'cyclone',
      needs: ['food', 'shelter', 'medical'],
      severity: 'critical',
      notes: 'Cyclone has damaged 47 homes near Panchayat office. Families need immediate shelter and food. 3 elderly patients require medical attention.',
      language: 'tamil'
    },
    {
      reporter: 'Anand Kumar (Field Agent)',
      ward: 'Nagapattinam W2',
      affectedFamilies: 120,
      crisisType: 'flood',
      needs: ['water', 'food', 'evacuation', 'rescue'],
      severity: 'critical',
      notes: 'Severe flooding. 120 families stranded. Rising water levels. Rescue boats needed immediately.',
      language: 'tamil'
    },
    {
      reporter: 'Meena Selvi (NGO Coordinator)',
      ward: 'Chennai N3',
      affectedFamilies: 35,
      crisisType: 'displacement',
      needs: ['shelter', 'clothing', 'food'],
      severity: 'high',
      notes: 'Fire destroyed 35 slum households in Dharavi adjacent area. Complete displacement.',
      language: 'hindi'
    },
    {
      reporter: 'Ravi Shankar (Volunteer)',
      ward: 'Madurai W4',
      affectedFamilies: 28,
      crisisType: 'medical',
      needs: ['medical', 'water'],
      severity: 'high',
      notes: 'Diarrhea outbreak affecting 28 families. Contaminated water supply. Urgent medical camps needed.',
      language: 'tamil'
    },
    {
      reporter: 'Sunita Devi (ASHA Worker)',
      ward: 'Trichy W5',
      affectedFamilies: 60,
      crisisType: 'flood',
      needs: ['food', 'water', 'shelter'],
      severity: 'high',
      notes: 'River overflow has flooded low-lying areas. 60 families need food and temporary shelter.',
      language: 'tamil'
    },
    {
      reporter: 'Mohammed Ali (Field Worker)',
      ward: 'Cuddalore W9',
      affectedFamilies: 25,
      crisisType: 'cyclone',
      needs: ['infrastructure', 'shelter', 'food'],
      severity: 'moderate',
      notes: 'Cyclone damaged rooftops of 25 families. Repair assistance needed.',
      language: 'tamil'
    },
    {
      reporter: 'Priya Rangarajan (NPC)',
      ward: 'Villupuram W10',
      affectedFamilies: 15,
      crisisType: 'drought',
      needs: ['water', 'food'],
      severity: 'moderate',
      notes: 'Severe water scarcity. Crops failed. 15 families need drinking water supply.',
      language: 'tamil'
    },
    {
      reporter: 'Gopal Singh (Local Volunteer)',
      ward: 'Salem W6',
      affectedFamilies: 8,
      crisisType: 'fire',
      needs: ['shelter', 'clothing', 'food', 'counseling'],
      severity: 'moderate',
      notes: 'Fire incident at textile factory residential area. 8 families lost belongings.',
      language: 'hindi'
    }
  ];

  const VOLUNTEERS = [
    { name: 'Ramesh Kumar', skills: ['Flood Rescue', 'Medical First Aid'], karmaPoints: 420 },
    { name: 'Priya Nair', skills: ['Logistics', 'Coordination'], karmaPoints: 315 },
    { name: 'Arjun Singh', skills: ['Structural Assessment', 'Engineering'], karmaPoints: 287 },
    { name: 'Deepa Menon', skills: ['Counseling', 'Child Care'], karmaPoints: 198 },
    { name: 'Vijay Rajan', skills: ['Water Purification', 'Public Health'], karmaPoints: 356 },
  ];

  // ═══════════════════════════════════════════════
  // MASTER USER STORY GENERATOR
  // ═══════════════════════════════════════════════
  async function generate(count = 8, speed = 'normal') {
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, speed === 'fast' ? ms / 3 : ms));

    showToast('🚀 Generating SevakOS demo data…', 'info');

    // Trigger 3D data flow animation
    document.dispatchEvent(new CustomEvent('sevakos:data-flow'));

    // Phase 1: FieldMind Reports
    const reportsToGenerate = CRISIS_REPORTS.slice(0, count);

    for (let i = 0; i < reportsToGenerate.length; i++) {
      const raw = reportsToGenerate[i];
      const report = FieldMindUI.buildCrisisReportJSON({
        ...raw,
        coords: generateCoords(raw.ward),
        inputMode: 'generated'
      });

      // Use API Gateway to submit (triggers full pipeline)
      APIGateway.execute('fieldmind.submit', report);

      await delay(400 + Math.random() * 300);
    }

    showToast(`✅ ${reportsToGenerate.length} reports submitted — NeedPulse analyzing…`, 'success');
    await delay(1500);

    // Phase 2: Deploy Volunteers
    for (const vol of VOLUNTEERS.slice(0, 3)) {
      const incidents = SevakState.getState().crisisgrid.incidents;
      const ward = incidents[Math.floor(Math.random() * Math.max(incidents.length, 1))]?.ward || 'Thanjavur W1';
      SevakState.deployVolunteer({ ...vol, ward });
      await delay(300);
    }

    await delay(1000);

    // Phase 3: Mint SBTs for volunteers
    for (const vol of VOLUNTEERS.slice(0, 3)) {
      SevakState.mintSBT({
        ...vol,
        ward: 'Thanjavur W1',
        verifiedBy: 'Priya Sharma (District Coordinator)'
      });
      await delay(300);
    }

    await delay(1000);

    // Phase 4: Karma contributions to top proposals
    await delay(2000); // Wait for proposals to be auto-created
    const proposals = SevakState.getState().karmadao.proposals;
    if (proposals.length) {
      const contributions = [
        { amount: 5000, contributor: 'Arun (RWA President)' },
        { amount: 3000, contributor: 'Community Member 1' },
        { amount: 2000, contributor: 'Community Member 2' },
        { amount: 8000, contributor: 'Local Businessman' },
        { amount: 1500, contributor: 'Anonymous Donor' },
        { amount: 12000, contributor: 'Corporate CSR Fund' },
      ];

      for (const contrib of contributions) {
        const targetProposal = proposals[Math.floor(Math.random() * Math.min(proposals.length, 3))];
        if (targetProposal?.status === 'active') {
          SevakState.contributeKarma(targetProposal.id, contrib.amount, contrib.contributor);
          await delay(400);
        }
      }
    }

    showToast('🎉 Demo data generation complete! All 4 layers are now active.', 'success');

    // Update hero metrics
    updateHeroMetrics();

    return { success: true, reports: reportsToGenerate.length };
  }

  // ═══════════════════════════════════════════════
  // MASTER STORY: STEP-BY-STEP WALKTHROUGH
  // ═══════════════════════════════════════════════
  async function runMasterStory() {
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    showToast('▶️ Running Master User Story: Cyclone Tamil Nadu Response', 'info');
    await delay(1000);

    // Step 1: Lakshmi submits a voice report
    showToast('👩 Lakshmi (ASHA Worker) — Submitting voice report from Thanjavur...', 'info');
    const report = FieldMindUI.buildCrisisReportJSON({
      reporter: 'Lakshmi Devi (ASHA Worker — Thanjavur)',
      ward: 'Thanjavur W1',
      affectedFamilies: 47,
      crisisType: 'cyclone',
      needs: ['food', 'shelter', 'medical', 'evacuation'],
      severity: 'critical',
      notes: 'Cyclone destroyed 47 homes near Panchayat office, Ward 1, Thanjavur. 3 elderly patients. Urgent need.',
      coords: { lat: 10.7870, lng: 79.1378 },
      inputMode: 'voice',
      language: 'tamil',
      transcript: 'சுழல்காற்று காரணமாக 47 குடும்பங்கள் பாதிக்கப்பட்டுள்ளன. உடனடி உதவி தேவை.',
      confidence: 0.94
    });

    APIGateway.execute('fieldmind.submit', report);
    await delay(2000);

    // Step 2: NeedPulse scores it critical
    showToast('🧠 NeedPulse AI — Analyzing with weather signals (Cyclone Warning active)...', 'info');
    await delay(2500);

    // Step 3: CrisisGrid shows the hotspot
    showToast('🗺️ CrisisGrid — Ward 1 Thanjavur flagged as CRITICAL ZONE on grid...', 'info');
    await delay(1500);

    // Step 4: Arun votes on proposal
    showToast('🗳️ Arun (RWA President) — Voting on emergency relief proposal...', 'info');
    await delay(1000);

    const proposals = SevakState.getState().karmadao.proposals;
    if (proposals.length) {
      SevakState.contributeKarma(proposals[0].id, 10000, 'Arun (RWA President)');
      SevakState.contributeKarma(proposals[0].id, 8000, 'Ward Treasury Auto-Release');
      SevakState.contributeKarma(proposals[0].id, 5000, 'Corporate CSR Pool');
    }
    await delay(1500);

    // Step 5: Ramesh deployed
    showToast('🚀 Ramesh Kumar — Semantic match found! Deploying flood rescue expert...', 'info');
    SevakState.deployVolunteer({
      name: 'Ramesh Kumar',
      skills: ['Flood Rescue', 'Medical First Aid', 'Evacuation'],
      ward: 'Thanjavur W1',
      karmaPoints: 420
    });
    await delay(1000);

    // Step 6: SBT minted
    SevakState.mintSBT({
      name: 'Ramesh Kumar',
      skills: ['Flood Rescue', 'Medical First Aid'],
      ward: 'Thanjavur W1',
      karmaPoints: 450,
      verifiedBy: 'Priya Sharma (District NGO Coordinator)'
    });
    await delay(500);

    showToast('✅ Master User Story complete! Check all 4 layers for live data.', 'success');
    updateHeroMetrics();
  }

  // ═══════════════════════════════════════════════
  // CONTINUOUS SIMULATION
  // ═══════════════════════════════════════════════
  let simulationInterval = null;

  function startContinuousSimulation() {
    if (simulationInterval) return;
    simulationInterval = setInterval(() => {
      // Randomly add a new report every ~30 seconds
      if (Math.random() < 0.4) {
        const raw = CRISIS_REPORTS[Math.floor(Math.random() * CRISIS_REPORTS.length)];
        const report = FieldMindUI.buildCrisisReportJSON({
          ...raw,
          reporter: generateReporterName(),
          affectedFamilies: Math.floor(raw.affectedFamilies * (0.5 + Math.random())),
          coords: generateCoords(raw.ward),
          inputMode: 'auto'
        });
        APIGateway.execute('fieldmind.submit', report);
      }

      // Add contribution
      const proposals = SevakState.getState().karmadao.proposals.filter(p => p.status === 'active');
      if (proposals.length && Math.random() < 0.3) {
        const p = proposals[Math.floor(Math.random() * proposals.length)];
        SevakState.contributeKarma(p.id, Math.floor(Math.random() * 2000) + 200, generateReporterName());
      }

      updateHeroMetrics();
    }, 12000);

    console.log('[MockGenerator] Continuous simulation started');
  }

  function stopContinuousSimulation() {
    if (simulationInterval) {
      clearInterval(simulationInterval);
      simulationInterval = null;
    }
  }

  // ═══════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════
  function generateCoords(ward) {
    const baseCoords = {
      'Thanjavur W1': { lat: 10.787, lng: 79.138 },
      'Nagapattinam W2': { lat: 10.765, lng: 79.844 },
      'Chennai N3': { lat: 13.0827, lng: 80.2707 },
      'Madurai W4': { lat: 9.9252, lng: 78.1198 },
      'Trichy W5': { lat: 10.7905, lng: 78.7047 },
      'Salem W6': { lat: 11.6643, lng: 78.1460 },
      'Cuddalore W9': { lat: 11.7480, lng: 79.7714 },
      'Villupuram W10': { lat: 11.9393, lng: 79.4936 }
    };
    const base = baseCoords[ward] || { lat: 10.5 + Math.random() * 3, lng: 78 + Math.random() * 3 };
    return { lat: base.lat + (Math.random() - 0.5) * 0.05, lng: base.lng + (Math.random() - 0.5) * 0.05 };
  }

  function generateReporterName() {
    const names = ['Kavitha R.', 'Murugan S.', 'Saranya K.', 'Dinesh P.', 'Latha M.', 'Bala Kumar', 'Nirmala D.', 'Suresh V.'];
    return names[Math.floor(Math.random() * names.length)];
  }

  function updateHeroMetrics() {
    const state = SevakState.getState();
    animateCounter('heroReports', state.fieldmind.reports.length);
    animateCounter('heroFunded', '₹' + (state.karmadao.treasury.total).toLocaleString());
    animateCounter('heroVolunteers', state.crisisgrid.volunteers.length);
    animateCounter('heroWards', state.dashboard.activeWards || state.crisisgrid.incidents.length);
  }

  function animateCounter(elementId, targetValue) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (typeof targetValue === 'string') {
      el.textContent = targetValue;
      el.style.transform = 'scale(1.1)';
      setTimeout(() => { el.style.transform = 'scale(1)'; }, 300);
      return;
    }

    const current = parseInt(el.textContent.replace(/\D/g, '')) || 0;
    if (current === targetValue) return;

    const step = Math.ceil(Math.abs(targetValue - current) / 15);
    let val = current;
    const interval = setInterval(() => {
      if (val < targetValue) val = Math.min(val + step, targetValue);
      else if (val > targetValue) val = Math.max(val - step, targetValue);
      el.textContent = val;
      if (val === targetValue) clearInterval(interval);
    }, 60);
  }

  return {
    generate,
    runMasterStory,
    startContinuousSimulation,
    stopContinuousSimulation,
    updateHeroMetrics,
    CRISIS_REPORTS
  };
})();
