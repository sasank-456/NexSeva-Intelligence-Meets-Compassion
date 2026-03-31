# SevakOS — The Nervous System of Community Relief

> **CortexX Global Hackathon 2026** | Unified Operating System for NGO Coordination

A production-ready, single-page application that integrates **four intelligent layers** into one living platform for community crisis response.

---

## 🧠 The Four Layers (Integrated Pipeline)

```
FieldMind → NeedPulse → CrisisGrid → KarmaDAO → Trust Ledger
   (L1)        (L2)        (L3)         (L4)        (Audit)
```

| Layer | Role | Technology |
|-------|------|------------|
| **FieldMind** | Multi-modal field data capture (Text/Voice/Image) | Sarvam AI STT, Claude Vision API |
| **NeedPulse** | AI prioritization engine with surge scoring | Proprietary algorithm + IMD/Twitter signals |
| **CrisisGrid** | Real-time ward heatmap visualization | Canvas 2D, WebSocket polling |
| **KarmaDAO** | Blockchain governance, funding & SBT credentials | Polygon simulation, ERC-5484 SBTs |

---

## ✅ Implemented Features

### Core Architecture
- **Global State Manager** (`js/state.js`) — Redux-like single source of truth
- **Central API Gateway** (`js/api-gateway.js`) — Routes data between all 4 layers with middleware
- **Trust Ledger** (`js/trust-ledger.js`) — Immutable blockchain simulation (hash-chained blocks)
- **Mock Data Generator** (`js/mock-generator.js`) — Full Master User Story demo

### Layer 1: FieldMind
- ✅ Text-mode crisis report form with 8 crisis types
- ✅ Voice recorder with Sarvam AI STT simulation (6 Indian languages)
- ✅ Image/PDF upload with Claude AI extraction simulation
- ✅ Standardized CrisisReport JSON schema (v2.0)
- ✅ Automatic geocoding simulation via Google Places NLP
- ✅ Real-time JSON display panel with syntax highlighting
- ✅ Recent reports list with severity indicators

### Layer 2: NeedPulse
- ✅ **Surge Score Formula**: `S = (U × 0.40) + (P × 0.30) + (R × 0.20) + (V × 0.10) + Δweather + Δsocial`
- ✅ Priority queue with rank cards and score breakdowns
- ✅ 4-bar breakdown per report (Urgency/Population/Resource/Volunteer)
- ✅ Filter by severity level (Critical/High/Moderate/Low)
- ✅ Sort by score, population, time, or type
- ✅ External signal fusion (IMD Weather, Twitter/X, Resource Inventory, Volunteer Pool)
- ✅ Auto-feeds reports to CrisisGrid and KarmaDAO

### Layer 3: CrisisGrid
- ✅ Canvas-based 48-ward grid heatmap (Tamil Nadu districts)
- ✅ Color-coded severity with animated pulse rings for critical zones
- ✅ Three map layers: Current Reality / 48-Hour Forecast / Volunteer Layer
- ✅ Interactive tooltips on hover
- ✅ Real-time incident sidebar
- ✅ Volunteer deployment panel
- ✅ System alert feed with auto-generation for critical incidents

### Layer 4: KarmaDAO
- ✅ Ward Treasury with funding progress visualization
- ✅ AI-generated funding proposals from crisis data
- ✅ Gas-free voting (Snapshot simulation)
- ✅ Karma contribution with preset amounts
- ✅ Auto-disbursement when funding goal is reached
- ✅ ERC-5484 Soulbound Token (SBT) minting simulation
- ✅ IPFS hash generation for credentials
- ✅ Wallet connection simulation (Polygon)

### Trust Ledger
- ✅ Immutable hash-chained block structure
- ✅ SHA-256-like hash function (simulated)
- ✅ Chain integrity verification
- ✅ Full transaction table with type badges
- ✅ Search + filter by transaction type
- ✅ CSV export functionality

### Dashboard
- ✅ Real-time KPI cards (Critical Reports, Affected Population, Funded, Volunteers)
- ✅ System health bar for all 4 modules
- ✅ Ward Severity Index chart (Chart.js bar)
- ✅ Need Distribution chart (Chart.js doughnut)
- ✅ 48-Hour Surge Forecast chart (Chart.js line)
- ✅ Live Event Feed (real-time streaming)
- ✅ Trust Ledger mini panel

### 3D Hero Section
- ✅ Three.js network visualization (nodes + connections)
- ✅ Animated pulse dots traveling through data pipeline
- ✅ Mouse-follow parallax rotation
- ✅ Particle field background
- ✅ Central orb with torus rings (heartbeat of SevakOS)

---

## 🚀 Quick Start

1. Open `index.html` in any modern browser
2. Click **"Generate Live Demo Data"** to populate all 4 layers
3. Navigate using the top navigation bar
4. **Keyboard shortcuts:**
   - `Ctrl+Shift+D` — Fast demo data generation
   - `Ctrl+Shift+S` — Run Master User Story (Lakshmi → Priya → Arun → Ramesh)
   - `Escape` — Close modals

---

## 📂 File Structure

```
sevakos/
├── index.html              # Main SPA
├── css/
│   └── style.css           # Dark theme design system (~52KB)
├── js/
│   ├── state.js            # Global state manager + NeedPulse engine
│   ├── api-gateway.js      # Central API router (middleware pattern)
│   ├── fieldmind.js        # Layer 1 UI + report builder
│   ├── needpulse.js        # Layer 2 UI + prioritization display
│   ├── crisisgrid.js       # Layer 3 UI + canvas map
│   ├── karmadao.js         # Layer 4 UI + governance
│   ├── trust-ledger.js     # Immutable ledger + hash chain
│   ├── mock-generator.js   # Demo data + Master User Story
│   ├── dashboard.js        # Charts, feed, KPIs
│   ├── hero3d.js           # Three.js 3D scene
│   └── app.js              # Bootstrap + navigation
└── README.md
```

---

## 🔄 Data Flow Architecture

```
VOICE/TEXT/IMAGE → FieldMind.buildCrisisReportJSON()
                        ↓ [API Gateway: fieldmind.submit]
                   NeedPulseEngine.score()
                   S = (U×0.4) + (P×0.3) + (R×0.2) + (V×0.1) + signals
                        ↓ [API Gateway: needpulse.scored]
                   CrisisGrid.updateGrid() → Canvas heatmap
                        ↓ [if critical: auto-proposal]
                   KarmaDAO.createProposal()
                        ↓ [community voting → Snapshot]
                   SmartContract.disburse() → Polygon
                        ↓
                   SBT.mint() → IPFS → KarmaPoints++
                        ↓
                   TrustLedger.log() [every step immutably]
```

---

## 🌐 Technology Stack

| Concern | Technology |
|---------|-----------|
| Frontend | Vanilla HTML5 + CSS3 + JavaScript (ES2020) |
| 3D Graphics | Three.js r158 |
| Charts | Chart.js v4 |
| Icons | Font Awesome 6 |
| Typography | Inter + JetBrains Mono |
| State | Custom Redux-like event system |
| Blockchain | Simulated Polygon / Hash-chaining |
| AI APIs | Simulated (Sarvam AI, Claude, Cohere) |
| Geospatial | Canvas 2D (ward grid) |
| Persistence | Browser state (upgradeable to Table API) |

---

## 🎯 Master User Story

The **"Tamil Nadu Cyclone Response"** flow:

1. **Lakshmi** (ASHA Worker) records voice report in Tamil → FieldMind transcribes
2. **NeedPulse** scores it 85/100 (critical) based on cyclone signals from IMD
3. **CrisisGrid** marks Thanjavur Ward 1 as critical zone (red on map)
4. **AI** auto-generates DAO proposal: "Relief Fund: Thanjavur W1 — ₹42,000"
5. **Arun** (RWA President) + community vote → Snapshot → Smart contract executes
6. **Ramesh** (Volunteer) matched by skill vector → deployed → SBT minted
7. Every step logged to **Trust Ledger** (immutable audit chain)

---

## 🔮 Next Steps for Production

- [ ] Replace simulated APIs with real Sarvam AI / Claude API calls
- [ ] Integrate Supabase (PostgreSQL) for persistence
- [ ] Add Mapbox GL JS for real ward polygon rendering
- [ ] Deploy smart contracts to Polygon Mumbai testnet
- [ ] Add Web3/MetaMask wallet integration (wagmi + RainbowKit)
- [ ] Implement offline PWA with IndexedDB + Service Workers
- [ ] Add Snapshot.org SDK for real gas-free voting
- [ ] React Native Expo app for volunteers

---

## 📊 API Routes (Gateway)

| Route | Handler | Direction |
|-------|---------|-----------|
| `fieldmind.submit` | processFieldReport | FieldMind → NeedPulse |
| `needpulse.scored` | updateGrid | NeedPulse → CrisisGrid |
| `needpulse.critical` | autoCreateProposal | NeedPulse → KarmaDAO |
| `crisisgrid.select` | triggerProposal | CrisisGrid → KarmaDAO |
| `karmadao.contribute` | logContribution | KarmaDAO → Ledger |

---

*SevakOS — "Sevak" (Sanskrit: servant/helper) + OS (Operating System) — Built for CortexX Global Hackathon 2026*
