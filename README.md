# 🖥️ GeoQuery Frontend

> React + Redux + D3.js dashboard that visualises country intelligence data via the [GeoQuery GraphQL API](https://github.com/Him97kr/geoquery).

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev)
[![Redux](https://img.shields.io/badge/Redux_Toolkit-2.0-764ABC?logo=redux)](https://redux-toolkit.js.org)
[![Apollo](https://img.shields.io/badge/Apollo_Client-3.9-311C87?logo=apollographql)](https://apollographql.com)
[![D3](https://img.shields.io/badge/D3.js-7.0-F9A03C?logo=d3dotjs)](https://d3js.org)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3.4-38BDF8?logo=tailwindcss)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/Tests-Jest_%2B_Enzyme-C21325?logo=jest)](https://jestjs.io)

---

## 🌐 Live

| | URL |
|---|---|
| **Dashboard** | https://him97kr.github.io/geoquery-dashboard |
| **GraphQL API** | https://geoquery.onrender.com |
| **GraphQL Playground** | https://geoquery.onrender.com/playground |
| **GeoPilot AI agent** | https://geopilot-6gim.onrender.com/docs |

---

## 🎬 Demo

![GeoQuery Dashboard Demo](public/demo.gif)

---

## 📸 public

### Home — Global Stats + World Map
![Home](public/home.png)

### GeoPilot
![GeoPilot](public/geopilot.png)

### Rankings — Bar Chart
![Bar](public/rankings-bar.png)

### Rankings — Bubble Chart
![Bubble](public/rankings-bubble.png)

### Rankings — Treemap
![Treemap](public/rankings-tree.png)

### Rankings — Line Chart
![Line](public/rankings-line.png)

### Explorer — Country Search & Filter
![Explorer](public/explorer.png)

### Country Detail
![Country Detail](public/country-detail.png)

### Outbreak — WHO Outbreak Alerts
![Outbreak](public/outbreaks.png)

### GraphQL Playground
![Playground](public/playground.png)

---

## ✨ Features

- **Home** — global stats dashboard with world choropleth map
- **Explorer** — searchable, filterable, sortable country grid
- **Rankings** — bar charts, bubble charts, line charts via D3.js
- **Outbreaks** — WHO disease alert map and alert cards
- **Country Detail** — full demographics, COVID stats, WHO alerts per country
- **GeoPilot AI assistant** — floating chat for trip planning, world-health research and questions about the GeoQuery data (see [GeoPilot](#-geopilot-ai-assistant))
- **Redux Toolkit** — global state for filters, UI, and country data
- **Apollo Client** — GraphQL queries with fragment reuse and cache-first policy
- **D3.js** — bar, line, bubble, choropleth charts all animated

---

## 🤖 GeoPilot AI Assistant

An **✦ Ask GeoPilot** button (bottom-right) opens a chat panel backed by the [GeoPilot](https://github.com/Him97kr/GeoPilot) agent, built on Google ADK with a free-tier Gemini model.

- **Modes** — Auto (routes automatically), Trip planner, Health research (WHO, PubMed, GenBank, DDBJ), Data (GeoQuery)
- **Streaming answers** with live status ("Searching PubMed…", "Looking up country data…") and a Stop button
- **Context-aware** — knows the current page, the country you are viewing and active filters, and suggests prompts to match
- **Safe rendering** — replies are rendered by a small built-in markdown renderer (no `innerHTML`, http/https links only)
- **Free-tier friendly** — the agent runs on Render's free plan, so the first message after idle can take ~30 s while it wakes up

> AI-generated answers are not medical advice. Verify important information.

**Configuration** — set the agent URL in the env file; if `VITE_GEOPILOT_URL` is unset the widget is hidden:

```bash
VITE_GEOPILOT_URL=http://localhost:8081   # local agent (.env.development)
VITE_GEOPILOT_URL=https://geopilot-6gim.onrender.com   # .env.production
```

The agent must allow this site's origin via its `CORS_ORIGINS` setting (e.g. `http://localhost:3000,https://him97kr.github.io`). No API keys live in the dashboard — the Gemini key stays on the agent server.

Code: `src/api/geopilot.js` (SSE client), `src/components/geopilot/` (widget + markdown renderer).

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- [GeoQuery API](https://github.com/Him97kr/geoquery) running on `localhost:8080`

```bash
# Clone
git clone https://github.com/Him97kr/geoquery-dashboard.git
cd geoquery-dashboard

# Install
npm install

# Set environment (dev) — GeoPilot is optional
echo "VITE_GRAPHQL_URL=http://localhost:8080/graphql" > .env.local
echo "VITE_GEOPILOT_URL=http://localhost:8081" >> .env.local

# Start dev server
npm run dev
```

Open `http://localhost:3000/geoquery-dashboard`

To use GeoPilot locally, run the [agent](https://github.com/Him97kr/GeoPilot) on port 8081 (`python -m uvicorn geopilot.server:app --port 8081`) with `CORS_ORIGINS=http://localhost:3000`. Or point `VITE_GEOPILOT_URL` at the deployed agent.

---

## 🧪 Testing

Unit and component tests run on **Jest + Enzyme**, covering Redux slices, hooks, D3 charts, and pages. Test files live under `src/tests/`, mirroring the `src/` layout.

```bash
npm test              # run once
npm run test:watch    # watch mode
npm run test:coverage # with coverage report
```

---

## 🚢 Deploy to GitHub Pages

```bash
# Set production API URL
echo "VITE_GRAPHQL_URL=https://geoquery.onrender.com/graphql" > .env.production
echo "VITE_GEOPILOT_URL=https://geopilot-6gim.onrender.com" >> .env.production

# Build and deploy
npm run deploy
```

---

## 🏗️ Architecture

```
Redux Store
├── countries  — list, selected, globalStats, topPopulation, topCovid, outbreaks
├── filters    — search, region, sort column, sort direction, rank limit
└── ui         — active chart type, map metric

GeoPilotWidget  →  GeoPilot agent (POST /chat/stream, SSE)
└── local React state (messages, mode, session id); context from Redux + router

Apollo Client  →  GeoQuery GraphQL API (Render)
└── Queries: country, countries, searchCountries,
             globalStats, topByPopulation, topByCovid,
             countriesWithOutbreaks
    └── Synced into Redux via custom hooks (useCountryData.js)

D3.js Charts
├── BarChart          — population, density, COVID rankings
├── BubbleChart       — population vs density vs COVID (log axes)
├── TreemapChart      — world population hierarchy by region
├── LineChart         — normalized multi-metric comparison (top 20)
└── ChoroplethMap     — world map with log-scale coloring, 3 metrics
```

---

## 📦 Stack

| Library | Purpose |
|---|---|
| React 18 | UI framework |
| Redux Toolkit | Global state — filters, UI, cached data |
| Apollo Client | GraphQL fetching + cache-first policy |
| D3.js v7 | All charts and world map |
| React Router v6 | Client-side routing |
| Tailwind CSS v3 | Utility-first dark theme styling |
| Vite | Build tool |
| Jest + Enzyme | Unit & component testing |
| [GeoPilot](https://github.com/Him97kr/GeoPilot) | AI assistant (Google ADK, free-tier Gemini) — chat widget |

---

## 🔗 Related Projects

| Project | Description |
|---|---|
| [GeoQuery](https://github.com/Him97kr/geoquery) | Go GraphQL API that powers this frontend |
| [GeoPilot](https://github.com/Him97kr/GeoPilot) | Google ADK AI agent behind the dashboard's chat assistant |
| [GeoVitals](https://github.com/Him97kr/chrome-extension-geovitals) | Chrome extension exploring similar country data |
| [World Population Dashboard](https://github.com/Him97kr/world-population-dashboard) | D3.js population visualisation |

---

## 👨‍💻 Author

**Himanshu**
- GitHub: [@Him97kr](https://github.com/Him97kr)
- LinkedIn: [Himanshu Kumar](https://in.linkedin.com/in/himanshu-kumar-518b71192)

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
