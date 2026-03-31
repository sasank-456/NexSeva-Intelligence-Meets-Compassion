<div align="center">
  <img src="frontend/public/images/nexseva-logo.png" width="100" />
  <h1>NexSeva — Intelligence Meets Compassion</h1>
  <p>An AI + Blockchain Community Relief Platform for Disaster Management.</p>

  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
  [![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-00a393?logo=fastapi)](https://fastapi.tiangolo.com/)
  [![Polygon](https://img.shields.io/badge/Polygon-Web3-8247E5?logo=polygon)](https://polygon.technology/)
</div>

---

## 🌪️ The Problem
During massive disasters (like localized flooding or cyclones), traditional crisis management struggles with:
1. **Reporting bottlenecks** leading to hidden pockets of extreme need.
2. **Resource misallocation** where highly vocal areas receive surplus while silent but critical areas suffer.
3. **Lack of transparency** around relief fund distribution.

## 💡 The Solution: NexSeva
NexSeva acts as a decentralized **Nervous System** for disaster relief. By fusing real-time field data with AI-driven triage (NeedPulse) and executing autonomous, transparent funding through smart contracts (KarmaDAO), NexSeva ensures that every voice is evaluated equitably and every hand is helped instantly.

***

## 🧠 Core Architecture (The 4 Layers)

| Layer | System | Description |
|---|---|---|
| **Layer 1** | 📡 **FieldMinds** | A secure, authenticated gateway for authorized NGOs and volunteers to report ground realities, equipped with multi-modal ingestion. |
| **Layer 2** | 🧠 **NeedPulse** | An AI prioritization engine that calculates a dynamic "Surge Score" combining algorithmic urgency, affected population metrics, and external API signals (like IMD weather or social media sentiment). |
| **Layer 3** | 🗺️ **CrisisGrid** | A real-time geospatial command center used to map incidents, predict spread patterns, and tactically deploy on-the-ground volunteer forces. |
| **Layer 4** | 🏛️ **KarmaDAO** | A blockchain-governed treasury that auto-generates transparent funding proposals for verified critical zones. Upon funding, contributors receive Karma and volunteers earn immutable SBTs (Soulbound Tokens). |
| **Audit** | 🔗 **TrustLedger** | A side-chain explorer validating every interaction—from the moment an NGO submits a report to the final disbursement of funds—on the Polygon network to guarantee zero tampering. |

***

## 🛠️ Technology Stack
- **Frontend App**: Next.js 14 (App Router), React, Tailwind CSS, Zustand (State Management), React Three Fiber (3D Visuals)
- **Neural Backend API**: FastAPI, Python 3.10+, LLM Integrations (Scoring & NLP)
- **Smart Contracts**: Solidity (deployed on Polygon testnet)
- **Database**: Supabase / PostgreSQL

***

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- Python (3.10+)
- Metamask / Web3 Wallet for KarmaDAO interactions

### 1. Start the Frontend
The frontend features an ultra-responsive dark-mode dashboard.
```bash
cd frontend
npm install
npm run dev
```
> Access locally: `http://localhost:3000` (or 3001) <br>
> *Note for testing the NGO gateway:* Use the credentials **sasankgade@gmail.com** / **sasank** in the FieldMinds portal.

### 2. Start the AI Backend
The neural engine API exposes endpoints for the NeedPulse algorithms.
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
> Access interactive API docs: `http://localhost:8000/docs`

### 3. Smart Contracts (Optional Local Dev)
For modifying the Karma DAO rules or SBT definitions:
```bash
cd contracts
# Use hardhat or your framework of choice
npx hardhat compile
```

***

## 🎨 User Interface (NexSeva Standard)
The platform is designed around a modern **Glassmorphism** visual language, characterized by:
- Deep backdrops (`#0d1117`) with cyan data accents (`#00d4ff`).
- Blurred interactive layers and premium micro-animations (Framer Motion).
- Live pulsing indicators reflecting realtime sub-system synchronization.

***

## 🤝 Contributing
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.
