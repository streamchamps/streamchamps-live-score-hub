# StreamChamps Live Score Hub

React + Vite + Vercel project for a StreamChamps-branded live score ticker.

## Setup
1. Upload all files to GitHub repo `streamchamps-live-score-hub`.
2. In Vercel, import the repo.
3. Add Environment Variable:
   - Name: `BALLDONTLIE_API_KEY`
   - Value: your balldontlie API key
4. Deploy.

The API key is used only in `/api/scores.js`, so it is not exposed in the browser code.
