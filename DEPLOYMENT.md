# Sada-e-Pul deployment

## Architecture

Sada-e-Pul is deployed as one public Node.js web service. The same service serves the browser frontend and the `/api/translate` backend endpoint, so the browser does not need a separate CORS configuration.

## Render deployment

The repository contains `render.yaml`. In Render, choose **New → Blueprint**, connect this repository, and select the `render.yaml` file. Render will create the service with:

- Node.js runtime
- `npm start` as the start command
- Public HTTPS access
- Automatic deploys when the connected `main` branch changes
- OpenAI and LibreTranslate environment variables kept outside Git

Set `OPENAI_API_KEY` in the service environment for the best translation quality. Do not commit the key.

## GitHub Actions

- `.github/workflows/ci.yml` runs JavaScript validation on pushes and pull requests.
- `.github/workflows/render-deploy.yml` can trigger an explicit Render deploy hook.
- To use the deploy-hook workflow, add a repository secret named `RENDER_DEPLOY_HOOK_URL` from the Render service's Deploy Hook settings.

The Render Blueprint's built-in GitHub integration is the preferred automatic deployment path; the deploy-hook workflow is available when you want GitHub Actions to control the deploy trigger.
