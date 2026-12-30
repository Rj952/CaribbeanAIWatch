# Caribbean AI Watch

Where Jamaica and the Caribbean stand on AI: current news by sector (never older than 7 days),
country readiness with flags, sector risks, "what if AI stops" scenarios, a data-protection
self-check, and a locked 5-Year Preparedness Plan for members.

Created by Dr. Rohan Jowallah.

## AI Preparedness Assessment (`builder.html`)
- **Free:** a profile, a readiness matrix across six pillars, and a readiness snapshot (score, gap table, priority pillars).
- **Full assessment and 5-year plan:** encrypted in `data/assessment.enc.js` (AES-256 with PBKDF2-SHA256). It opens only with a personal code issued after a Strategy Consultation with Dr. Rohan Jowallah, and continues from the snapshot.
- Runs entirely in the browser. No AI, no server, no tracking.
- Every plan carries the line "Framework inspired by Dr. Rohan Jowallah, AI Consultant and Keynote Speaker".
- To turn on email booking, set `contactEmail` in `js/framework.js`.

The Caribbean AI Preparedness Framework © 2026 Dr. Rohan Jowallah. All rights reserved.

## How it stays current
- `scripts/fetch_news.py` (standard-library Python) pulls Caribbean AI news and keeps only stories from the last 7 days.
- The same script collects **The bright side**: uplifting AI stories from Jamaica, the Caribbean and the world. A headline must match `GOOD_RE` / `GOOD_CARIB_RE` (a clear benefit) and none of `BAD_RE` (harm, worry, dispute). Edit those lists to tune it.
- `.github/workflows/update-news.yml` runs it 3 times a day on GitHub and commits `data/news.json` + `data/news.js`.
- The page also hides anything older than 7 days in the reader's browser, and shows a warning if the feed hasn't refreshed in 2 days.

## Files
- `index.html`, `css/style.css`, `js/app.js`: the site
- `js/content.js`: sector, scenario and checklist text (edit freely)
- `data/countries.js`: country facts with sources (checked 11 Dec 2026)
- `data/roadmap.enc.js`: the encrypted 5-Year Plan

## The locked 5-Year Plan
The plan is encrypted (AES-256-GCM) with an access code. Only people with the code can read it.
To change the plan or the code: open `PRIVATE-do-not-upload/lock-roadmap.html` from a local web server,
paste `roadmap.html`, enter a code, and put the downloaded `roadmap.enc.js` into `data/`.

**Never upload the `PRIVATE-do-not-upload` folder.**

## Run locally
    cd CaribbeanAIWatch && python3 -m http.server 8774
Then open http://localhost:8774
