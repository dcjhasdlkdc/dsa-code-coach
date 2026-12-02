# AI-Powered DSA Code Coach

A full-stack web app that reviews competitive-programming submissions from **Codeforces** and **LeetCode**. It detects logical errors and missed edge cases, suggests optimized solutions using an LLM (Google Gemini), and recommends **personalized practice problems** that target your weakest topics.

**Stack:** React 18 (Vite) · Node.js · Express · Google Gemini API · Codeforces REST API · LeetCode GraphQL

---

## Features

| Feature | What it does |
|---|---|
| **AI code analysis** | Finds logic bugs, edge cases, and performance issues with line numbers, concrete failing inputs, and fixes |
| **Static pre-checks** | Deterministic rules (int overflow, `(lo+hi)/2`, slow I/O, O(n²) loops, Python recursion limit, mutable defaults, un-reset globals) run *before* the LLM and ground its review |
| **Optimized solution** | Better approach, its complexity, and full code in the same language |
| **Profile import** | Pulls Codeforces rating, per-topic stats, and recent failed submissions; pulls LeetCode solved counts by tag |
| **Weakness model** | Scores each topic (0–100) from wrong-submission rate, topic coverage, and mistakes the AI found in your code |
| **Practice recommender** | Ranks unsolved problems by weak-topic fit, difficulty fit, and popularity, with a per-topic cap for variety |
| **History & stats** | Every analysis is stored; the dashboard breaks down mistakes by type and topic |

## Architecture

```
React (Vite) ──/api──▶ Express REST API
                         ├── /analyze ──▶ heuristics.js ─▶ prompt ─▶ Gemini ─▶ normalize + merge ─▶ store
                         ├── /profile ──▶ codeforces.js / leetcode.js (TTL cache) ─▶ weakness model
                         ├── /recommendations ─▶ recommender.js (CF problemset | curated LC pool)
                         └── /history ──▶ store.js (JSON file, Mongo-ready interface)
```

```
server/src
├── app.js                 Express app: CORS, JSON, rate limit, routes, error handler
├── routes/                analyze · profile · recommend · history  (zod-validated)
├── services/
│   ├── heuristics.js      static bug-detection rules
│   ├── llm.js             Gemini client: JSON mode, retry with exponential backoff, mock provider
│   ├── analyzer.js        pipeline: heuristics → LLM → normalize → merge/dedupe
│   ├── codeforces.js      user.info, user.status, problemset.problems → tag stats
│   ├── leetcode.js        GraphQL profile + tag counts
│   ├── recommender.js     weakness scoring + problem ranking
│   ├── cache.js           in-memory TTL cache
│   └── store.js           atomic JSON persistence
├── prompts/analyze.js     system prompt + JSON schema + line-numbered code
└── data/leetcodeProblems.js  curated interview problem pool
client/src
├── pages/                 Analyze · Profile · Recommendations · History
└── components/AnalysisResult.jsx
```

## Getting started

Requirements: Node.js 18 or later.

```bash
# 1. Backend
cd server
cp .env.example .env          # paste your free key from https://aistudio.google.com/apikey into GEMINI_API_KEY
npm install
npm run dev                   # http://localhost:5000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5173
```

No key yet? Set `LLM_PROVIDER=mock` in `server/.env`. The app runs fully and shows static-analysis findings only.

Run tests: `cd server && npm test` (19 tests: heuristics, recommender, Gemini client with a mocked fetch, API integration).

## REST API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Status and active LLM provider |
| `POST` | `/api/analyze` | Body: `{ code, language, verdict?, problem: { title?, url?, statement? }, userId?, platform? }` → stored analysis |
| `GET` | `/api/profile/:platform/:handle` | Platform stats, per-tag weakness, recent failed submissions |
| `GET` | `/api/recommendations?platform=&handle=&count=&tag=` | Ranked problem suggestions, each with a reason |
| `GET` | `/api/history?userId=` | Past analyses (without code) |
| `GET` | `/api/history/stats?userId=` | Mistake counts by type and topic |
| `GET` | `/api/history/:id` | Full analysis, including code |
| `DELETE` | `/api/history/:id` | Delete an analysis |

Example:

```bash
curl -X POST localhost:5000/api/analyze -H "Content-Type: application/json" -d '{
  "language": "C++", "verdict": "WRONG_ANSWER",
  "problem": { "title": "Max product of two elements" },
  "code": "int main(){ int n; cin>>n; int best=0; ... }"
}'
```

## How the recommender works

1. **Weakness per tag** (Codeforces):
   `0.5 × failRate + 0.3 × (1 − coverage) + 0.2 × coachMistakes`
   - `failRate = (wrong + 1) / (total + 2)` (Laplace smoothing, so a topic you have never tried counts as 50%, not 0% or 100%)
   - `coverage` = problems solved in the tag ÷ solved in your strongest tag
   - `coachMistakes` = how often the AI flagged this tag in your code (capped at 3)

   LeetCode has no public wrong-submission data, so it uses `0.7 × (1 − coverage) + 0.3 × coachMistakes`.
2. **Candidate filter:** unsolved problems only, rated between target − 200 and target + 300, where target = your rating rounded to the nearest 100, plus 100.
3. **Score:** `0.65 × weakTagFit + 0.25 × difficultyFit + 0.10 × popularity`
4. **Diversity:** at most ⌈count/3⌉ problems per primary tag.

## Design decisions (good to discuss in interviews)

- **Why static checks before the LLM?** They're cheap and deterministic. Fed into the prompt as "suspicions to verify", they cut hallucinated bugs and focus the model. They also keep the app useful when the LLM is unavailable.
- **Structured output:** Gemini JSON mode plus a schema in the prompt plus defensive normalization on the server. Never trust the shape of LLM output.
- **Line-numbered code in the prompt** lets the model cite exact lines.
- **Resilience:** retries with exponential backoff on 429/5xx, a 60s timeout, a per-IP rate limit on `/analyze` (protects the free-tier quota), and TTL caches for the Codeforces and LeetCode APIs (the CF problemset is about 1 MB, cached for 6 hours).
- **Pluggable layers:** `llm.js` gives one `complete()` function per provider, and `store.js` has a Mongo-shaped interface, so swapping providers or the database touches one file.
- **Limitation:** the Codeforces API doesn't expose submission source code, so the user pastes it. The app imports the problem, verdict, and language automatically.

## Possible extensions

- MongoDB and JWT auth for multi-user deployments
- Monaco editor, plus running user code against the generated edge cases in a sandbox (e.g. Judge0)
- Streaming LLM responses (SSE) for faster perceived latency
- Spaced repetition: resurface topics you failed after N days
