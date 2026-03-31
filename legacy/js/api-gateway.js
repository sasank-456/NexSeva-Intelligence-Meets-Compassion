/**
 * SevakOS Central API Gateway
 * Routes data between all 4 layers and handles cross-layer communication
 * Acts as the "nervous system's spinal cord"
 */

const APIGateway = (() => {
  'use strict';

  // ═══════════════════════════════════════════════
  // GATEWAY CONFIGURATION
  // ═══════════════════════════════════════════════
  const ROUTES = {
    // FieldMind → NeedPulse
    'fieldmind.submit': { handler: 'processFieldReport', target: 'needpulse' },
    // NeedPulse → CrisisGrid
    'needpulse.scored': { handler: 'updateGrid', target: 'crisisgrid' },
    // NeedPulse → KarmaDAO (high priority auto-proposal)
    'needpulse.critical': { handler: 'autoCreateProposal', target: 'karmadao' },
    // CrisisGrid → KarmaDAO (manual proposal from grid selection)
    'crisisgrid.select': { handler: 'triggerProposal', target: 'karmadao' },
    // KarmaDAO → Trust Ledger
    'karmadao.contribute': { handler: 'logContribution', target: 'ledger' }
  };

  const MIDDLEWARE = [];
  const REQUEST_LOG = [];

  // ═══════════════════════════════════════════════
  // MIDDLEWARE REGISTRATION
  // ═══════════════════════════════════════════════
  function use(middleware) {
    MIDDLEWARE.push(middleware);
  }

  // Built-in middleware: logger
  use(({ route, data, next }) => {
    REQUEST_LOG.push({ route, timestamp: Date.now(), dataSnapshot: JSON.stringify(data).substring(0, 100) });
    if (REQUEST_LOG.length > 200) REQUEST_LOG.shift();
    next();
  });

  // Built-in middleware: rate limiter simulation
  const rateLimits = {};
  use(({ route, data, next }) => {
    const key = `${route}_${Math.floor(Date.now() / 1000)}`;
    rateLimits[key] = (rateLimits[key] || 0) + 1;
    if (rateLimits[key] > 50) {
      console.warn(`[Gateway] Rate limit hit for route: ${route}`);
      return;
    }
    next();
  });

  // ═══════════════════════════════════════════════
  // ROUTE HANDLERS
  // ═══════════════════════════════════════════════
  const handlers = {

    /**
     * Process a field report through the full pipeline
     */
    processFieldReport(report) {
      console.log(`[Gateway → NeedPulse] Processing report: ${report.id}`);

      // Enrich report with metadata
      report.gatewayMeta = {
        receivedAt: Date.now(),
        route: 'fieldmind.submit',
        version: '2.0',
        enriched: true
      };

      // State update triggers the NeedPulse processing
      const enrichedReport = SevakState.addReport(report);
      SevakState.emit('gateway:report-processed', { report: enrichedReport });
      return enrichedReport;
    },

    /**
     * Update CrisisGrid with NeedPulse output
     */
    updateGrid(scoredReport) {
      console.log(`[Gateway → CrisisGrid] Updating grid with score: ${scoredReport.surgeScore}`);
      SevakState.emit('crisisgrid:incident-update', scoredReport);

      // Auto-proposal for critical reports
      if (scoredReport.priorityLevel === 'critical') {
        setTimeout(() => {
          handlers.autoCreateProposal(scoredReport);
        }, 1200);
      }

      return scoredReport;
    },

    /**
     * Auto-create a DAO proposal for high-priority incidents
     */
    autoCreateProposal(scoredReport) {
      if (scoredReport.priorityLevel !== 'critical' && scoredReport.priorityLevel !== 'high') return;
      console.log(`[Gateway → KarmaDAO] Auto-creating proposal for: ${scoredReport.ward}`);
      const proposal = SevakState.createProposal(scoredReport);
      SevakState.emit('karmadao:auto-proposal', proposal);
      return proposal;
    },

    /**
     * Trigger proposal from CrisisGrid selection
     */
    triggerProposal(incident) {
      console.log(`[Gateway → KarmaDAO] Triggering proposal for incident: ${incident.id}`);
      const proposal = SevakState.createProposal(incident);
      UIManager?.showProposalModal?.(proposal);
      return proposal;
    },

    /**
     * Log contribution to trust ledger
     */
    logContribution({ proposalId, amount, contributor }) {
      return SevakState.contributeKarma(proposalId, amount, contributor);
    }
  };

  // ═══════════════════════════════════════════════
  // PIPELINE EXECUTOR
  // ═══════════════════════════════════════════════
  function execute(route, data) {
    return new Promise((resolve, reject) => {
      let idx = 0;

      function next() {
        if (idx < MIDDLEWARE.length) {
          const mw = MIDDLEWARE[idx++];
          try { mw({ route, data, next }); }
          catch (e) { reject(e); }
        } else {
          // Execute handler
          const routeConfig = ROUTES[route];
          const handlerName = routeConfig?.handler;
          const handler = handlers[handlerName];

          if (!handler) {
            console.warn(`[Gateway] No handler for route: ${route}`);
            resolve(null);
            return;
          }

          try {
            const result = handler(data);
            resolve(result);
          } catch (e) {
            console.error(`[Gateway] Handler error [${route}]:`, e);
            reject(e);
          }
        }
      }

      next();
    });
  }

  // ═══════════════════════════════════════════════
  // EXTERNAL API SIMULATORS
  // ═══════════════════════════════════════════════
  const ExternalAPIs = {
    /**
     * Simulates Sarvam AI Speech-to-Text
     */
    async sarvamSTT(audioBlob, language = 'tamil') {
      await delay(1200);

      const transcripts = {
        tamil: [
          'சுழல்காற்று காரணமாக 47 குடும்பங்கள் பாதிக்கப்பட்டுள்ளன. உடனடி உணவு மற்றும் தங்குமிட உதவி தேவை.',
          'வெள்ளத்தால் பல வீடுகள் சேதமடைந்துள்ளன. மீட்பு குழு தேவை.',
          '23 குடும்பங்கள் மருத்துவ உதவி கேட்கின்றன. நிலைமை மோசமாக உள்ளது.'
        ],
        hindi: [
          '47 परिवार चक्रवात से प्रभावित हैं, तत्काल भोजन और आश्रय की आवश्यकता है।',
          'बाढ़ के कारण कई घर क्षतिग्रस्त हो गए हैं।',
          '15 बच्चों को चिकित्सा सहायता की जरूरत है।'
        ],
        telugu: [
          '47 కుటుంబాలు సైక్లోన్ వల్ల ప్రభావితమయ్యాయి. తక్షణ సహాయం అవసరం.',
          'వరద నీరు అనేక ఇళ్ళలోకి చొచ్చుకుపోయింది.'
        ],
        kannada: ['47 ಕುಟುಂಬಗಳು ಪ್ರಭಾವಿತವಾಗಿವೆ. ತಕ್ಷಣ ಸಹಾಯ ಅಗತ್ಯ.'],
        bengali: ['৪৭টি পরিবার ক্ষতিগ্রস্ত। অবিলম্বে সাহায্য প্রয়োজন।']
      };

      const arr = transcripts[language] || transcripts.tamil;
      return {
        transcript: arr[Math.floor(Math.random() * arr.length)],
        confidence: 0.87 + Math.random() * 0.1,
        language: language,
        processingTime: '1.2s',
        model: 'sarvam-2b',
        fallback: false
      };
    },

    /**
     * Simulates Claude AI document extraction
     */
    async claudeExtract(imageData) {
      await delay(2000);
      return {
        crisisType: ['flood', 'cyclone', 'medical', 'displacement'][Math.floor(Math.random() * 4)],
        affectedFamilies: Math.floor(Math.random() * 80) + 10,
        needs: ['food', 'water', 'shelter'].sort(() => Math.random() - 0.5).slice(0, 2),
        severity: ['high', 'critical', 'moderate'][Math.floor(Math.random() * 3)],
        location: 'Auto-detected from image',
        notes: 'Extracted by Claude Vision API — structural damage visible, families displaced',
        confidence: 0.82,
        model: 'claude-3-opus'
      };
    },

    /**
     * Simulates Google Places geocoding
     */
    async geocode(landmark) {
      await delay(400);
      return SevakState.generateRandomCoords();
    },

    /**
     * Simulates IMD weather signal
     */
    async getWeatherSignal() {
      await delay(300);
      const alerts = [
        'Cyclone warning: Category 2 depression in Bay of Bengal — landfall expected 48h',
        'Heavy rainfall alert: Tamil Nadu coastal districts — Red alert issued',
        'High wind advisory: Thanjavur, Nagapattinam districts — 65 kmph gusts',
        'Flood watch: Cauvery basin — dam discharge increased'
      ];
      return {
        alert: alerts[Math.floor(Math.random() * alerts.length)],
        level: ['high', 'moderate', 'moderate', 'low'][Math.floor(Math.random() * 4)],
        delta: 0.05 + Math.random() * 0.25,
        source: 'IMD RSS Feed'
      };
    },

    /**
     * Simulates Twitter/X social signals
     */
    async getSocialSignal() {
      await delay(250);
      return {
        mentions: Math.floor(Math.random() * 500) + 50,
        sentiment: 'distress',
        topHashtags: ['#TNFlood', '#CycloneRelief', '#TNRains'],
        pincodes: ['613001', '614001', '609001'],
        delta: 0.02 + Math.random() * 0.12,
        source: 'Twitter/X Filtered Stream'
      };
    }
  };

  // ═══════════════════════════════════════════════
  // POLLING / WEBSOCKET SIMULATION
  // ═══════════════════════════════════════════════
  let pollingInterval = null;

  function startRealTimePolling(intervalMs = 8000) {
    if (pollingInterval) return;

    pollingInterval = setInterval(async () => {
      try {
        // Fetch and update external signals
        const [weather, social] = await Promise.all([
          ExternalAPIs.getWeatherSignal(),
          ExternalAPIs.getSocialSignal()
        ]);

        const state = SevakState.getState();
        state.needpulse.externalSignals.weather = weather;
        state.needpulse.externalSignals.social = {
          level: social.mentions > 200 ? 'high' : social.mentions > 100 ? 'moderate' : 'low',
          desc: `${social.mentions} flood mentions (${social.pincodes.join(', ')})`,
          delta: social.delta
        };

        SevakState.emit('signals:updated', { weather, social });

        // Occasionally add volunteer position updates
        if (Math.random() < 0.3) {
          SevakState.emit('crisisgrid:volunteer-position', {
            volunteerId: 'vol-' + Math.floor(Math.random() * 5),
            coords: SevakState.generateRandomCoords(),
            timestamp: Date.now()
          });
        }

      } catch (e) {
        console.warn('[Gateway] Polling error:', e);
      }
    }, intervalMs);

    console.log(`[Gateway] Real-time polling started (${intervalMs}ms interval)`);
    return pollingInterval;
  }

  function stopPolling() {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  }

  // ═══════════════════════════════════════════════
  // UTILITY
  // ═══════════════════════════════════════════════
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function getRequestLog() { return [...REQUEST_LOG]; }

  // ═══════════════════════════════════════════════
  // PUBLIC API
  // ═══════════════════════════════════════════════
  return {
    execute,
    use,
    handlers,
    ExternalAPIs,
    startRealTimePolling,
    stopPolling,
    getRequestLog,
    ROUTES
  };
})();
