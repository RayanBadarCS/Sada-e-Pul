# Sada-e-Pul deployment

## Architecture

Sada-e-Pul is deployed as one public Vercel project. The browser frontend is served from the `public/` directory and the `/api/translate` endpoint runs as a Vercel serverless function. This keeps the frontend and backend on the same HTTPS origin.

## Vercel deployment

The project is connected to the `RayanBadarCS/Sada-e-Pul` GitHub repository. Every push to `main` creates a new Vercel deployment automatically.

The Vercel configuration is stored in `vercel.json`:

- `public/index.html`, `public/styles.css`, and `public/app.js` provide the frontend.
- `api/translate.js` provides the serverless translation endpoint.
- Node.js 22 is pinned in `package.json`.
- The public production URL is available from the Vercel project dashboard.

## Environment variables

For the best translation quality, add `OPENAI_API_KEY` in Vercel Project Settings → Environment Variables. Never commit that key to GitHub.

The fallback settings are:

- `OPENAI_MODEL`
- `LIBRETRANSLATE_URL`
- `LIBRETRANSLATE_API_KEY`

## GitHub Actions

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`. It installs the project and runs:

- JavaScript syntax validation for `server.js` and `public/app.js`
- The repository's automated checks before deployment

A successful GitHub Actions run is the gate for the Vercel-connected `main` branch.
