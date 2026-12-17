# Deployment & CI/CD Guide

This document provides a comprehensive overview of the deployment architecture, environment configuration, and CI/CD pipelines.

---

## 🏗 Part 1: Deployment & Infrastructure

The platform uses a fully serverless architecture on **Google Cloud Platform (GCP)**.

### Architecture Overview

The frontend (Angular), backend (FastAPI), and AI server are containerized and deployed to **Cloud Run**.

```mermaid
flowchart TB
    subgraph GitHub["GitHub (CDPworldwide/cdp-adapt-ex)"]
        Actions[GitHub Actions]
        SecretsGH[GitHub Secrets]
    end

    subgraph GCP["Google Cloud Platform"]
        WIF[Workload Identity Federation]
        AR[Artifact Registry]
        CR_FE[Cloud Run: Frontend]
        CR_BE[Cloud Run: Backend]
        CR_AI[Cloud Run: AI Server]
        SM[Secret Manager]
        SQL[(Cloud SQL: PostgreSQL)]
    end

    Actions -->|Auth via| WIF
    Actions -->|Push Images| AR
    Actions -->|Deploy| CR_FE
    Actions -->|Deploy| CR_BE
    Actions -->|Deploy| CR_AI
    CR_BE -->|Fetch Sensitive Config| SM
    CR_FE -->|Fetch API Keys at Build| SM
    CR_FE -->|Calls Ask CDP endpoints| CR_AI
    CR_BE -->|Query| SQL
    CR_AI -->|Fetch LLM config| SM
    SecretsGH -->|Infra Config| Actions
```

### 🌍 Environments & Branching

We maintain separate environments for development (including PR previews), pre and production. Feature PRs merge into `develop`, which deploys to pre; `develop` is merged into `main` to release to production.

| Workflow / Trigger | Environment | Backend Service | Frontend Service | AI Service | Cloud SQL Instance | Secret Prefix |
|--------|-------------|-----------------|------------------|------------|-------------------|---------------|
| `production-backend-deploy.yml` on `main` | `production` | `cdp-server-prod` | n/a | shared `cdp-ai-server` | `cdp-prod` | `production-` |
| `production-frontend-deploy.yml` on `main` | `production` | existing `cdp-server-prod` | `frontend-prod` | shared `cdp-ai-server` | `cdp-prod` | `production-` |
| `pre-production-backend-deploy.yml` on `develop` | `pre` | `cdp-server-pre` | n/a | shared `cdp-ai-server` | `aae-pre` | `pre-` |
| `pre-production-frontend-deploy.yml` on `develop` | `pre` | existing `cdp-server-pre` | `frontend-pre` | shared `cdp-ai-server` | n/a | `pre-` |
| `deploy.yml` manual dispatch | `production` | `cdp-server-prod` | `frontend-prod` | shared `cdp-ai-server` | `cdp-prod` | `production-` |
| Frontend PR previews | `development` / preview | matching `cdp-server-preview-{TITLE}-pr-X`, or shared `cdp-server-dev` | `frontend-preview-{TITLE}-pr-X` | shared `cdp-ai-server` | `cdp-test` | `development-` |
| Backend PR previews | `development` / preview | `cdp-server-preview-{TITLE}-pr-X` | n/a | shared `cdp-ai-server` | `cdp-test` | `development-` |
| Manual backend preview workflow | `development` | `cdp-server-dev` | n/a | shared `cdp-ai-server` | `cdp-test` | `development-` |

### Documentation Site

The Markdown docs in `docs/` are built with VitePress and served by the frontend Cloud Run image at `https://cdp-action-explorer.net/docs/`. VitePress uses `base: "/docs/"`, and frontend deploy workflows run `npm run docs:build:frontend` after the Angular build so the generated site lands in `frontend/dist/frontend/browser/docs`.

The frontend nginx config has a dedicated `/docs/` route with clean URL handling for VitePress pages such as `/docs/data` and `/docs/backend/database`. The former GitHub Pages workflow is retained as docs CI only; it validates both the standalone docs build and the frontend docs artifact build, but no longer deploys to `https://cdpworldwide.github.io/cdp-adapt-ex/`.

Docs builds can also compile in PostHog analytics from the same GitHub Actions variables used by the Angular frontend. Docs page views are tagged with `surface: "docs"`.

### 🛠 One-Time Infrastructure Setup

Before the first deployment, the following GCP infrastructure must be configured.

#### 1. Enable APIs
```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  sqladmin.googleapis.com \
  iam.googleapis.com
```

#### 2. Create Artifact Registry
```bash
gcloud artifacts repositories create cdp \
  --repository-format=docker \
  --location=us-central1 \
  --description="CDP Docker images"
```

### 🔑 Configuration & Secrets

Secrets are split between GitHub (for CI/CD infrastructure) and GCP Secret Manager (for application runtime).

#### GCP Secret Manager
Sensitive variables must be defined in Secret Manager with the appropriate environment prefix, except shared services such as `cdp-ai-server`, which use a `shared-` prefix. These are accessed by the application at runtime (Backend/AI server) or during the build process (Frontend).

| Secret Name | Description |
|-------------|-------------|
| `POSTGRES_PASSWORD` | Database user password. |
| `POSTGRES_HOST` | Database host (e.g., Cloud SQL Unix socket path). |
| `POSTGRES_DB` | Database name (e.g., `cdp`). |
| `POSTGRES_USER` | Database username. |
| `API_KEY` | Shared API key required by protected backend endpoints. |
| `LLM_API_KEY` | API Key for Vertex AI / Gemini. |
| `shared-AI_SERVER_API_KEY` | Shared key for the `cdp-ai-server` Cloud Run service and frontend builds that call it directly. |
| `ALLOWED_ORIGINS` | CORS origins (comma-separated). |
| `GOOGLE_MAPS_API_KEY` | Google Maps API Key. |

Frontend build-time settings are configured through GitHub Actions variables:

| Variable Name | Description |
|---------------|-------------|
| `FRONTEND_DISCLOSURE_TRENDS_SUMMARY_YEAR` | Year used to select the static disclosure trends summary; must correspond to a year with configured summary data. Defaults to `2025`. |
| `FRONTEND_GOOGLE_ANALYTICS_MEASUREMENT_ID` | GA4 web stream measurement ID, for example `G-XXXXXXXXXX`, compiled into the frontend when Google Analytics should be enabled. |
| `FRONTEND_GOOGLE_ANALYTICS_ENABLED` | Set to `true` to enable Google Analytics during frontend builds. Defaults to `false` when unset. |
| `FRONTEND_POSTHOG_KEY` | PostHog project key compiled into the frontend when analytics should be enabled. |
| `FRONTEND_POSTHOG_HOST` | PostHog ingestion host. Defaults to the first-party `/_cdp` reverse proxy path when unset. |
| `FRONTEND_POSTHOG_UI_HOST` | PostHog app host used for toolbar and dashboard links when ingestion is proxied. Defaults to `https://eu.posthog.com`. |
| `FRONTEND_POSTHOG_ENABLED` | Set to `true` to enable PostHog during frontend builds. Defaults to `false` when unset. |
| `FRONTEND_POSTHOG_SESSION_REPLAY_ENABLED` | Set to `false` to disable session replay in the docs build. Defaults to enabled when PostHog is enabled. |
| `FRONTEND_SENTRY_DSN` | Sentry frontend DSN compiled into the frontend when browser exception reporting should be enabled. |
| `FRONTEND_SENTRY_ENABLED` | Set to `true` to enable Sentry during frontend builds. Defaults to `false` when unset. |
| `FRONTEND_SENTRY_TRACES_SAMPLE_RATE` | Sentry performance tracing sample rate. Defaults to `0.05` when unset. |

Frontend builds set the Sentry release to the GitHub commit SHA and the Sentry environment to the workflow environment.

Google Analytics and PostHog are intentionally split by purpose. GA4 receives public, low-cardinality reporting events for dashboard use: page views, `location_viewed`, `search_location_selected`, `ai_chat_opened`, `ai_chat_query_submitted`, `feedback_opened`, and `user_role_selected`. PostHog receives the full product analytics stream, including detailed interaction events, richer event properties, exceptions, and session replay. New frontend analytics events should go through `AnalyticsService`; add GA4 event/property allowlist entries only for events that should be visible in the Google Analytics dashboard.

Slack notifications for large or recurring frontend errors should be configured in Sentry, not through a frontend webhook. Connect the Sentry Slack integration and add alert rules for production frontend issues, regressions, and error volume thresholds such as `10 events in 10 minutes`.

### 📈 Monitoring & Logs

#### View Deployment Logs
```bash
# List revisions for a service
gcloud run revisions list --service [SERVICE_NAME] --region us-central1

# View logs for the latest revision
gcloud run services describe [SERVICE_NAME] --region us-central1 --format="value(status.latestReadyRevisionName)" | \
  xargs -I {} gcloud logging read "resource.labels.revision_name={}" --limit 50
```

#### Performance Metrics
Monitoring can be found in the [Cloud Run Console](https://console.cloud.google.com/run) under each service:
- **Metrics Tab**: Request count, latency, memory/CPU utilization.
- **Log Health**: Set up Cloud Monitoring alerts for error rate thresholds.

---

## 🚀 Part 2: CI/CD Pipelines

Our automation is handled via GitHub Actions, following a modular "Orchestrator" pattern.

### 🔑 GitHub-GCP Authentication (WIF)

Before the pipelines can run, you must establish a secure connection between GitHub and Google Cloud using **Workload Identity Federation (WIF)**. This eliminates the need for long-lived service account keys.

- **Workload Identity Pool**: `github-actions`
- **Provider**: `github`
- **Setup Link**: [Follow the official Google guide for WIF setup](https://github.com/google-github-actions/auth#direct-wif).

### 🔑 Required GitHub Secrets

The following repository secrets must be configured in GitHub (**Settings > Secrets and variables > Actions**) for the pipelines to function:

| Secret Name | Description |
|-------------|-------------|
| `GCP_PROJECT_ID` | Your Google Cloud Project ID. |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | The full resource name of the WIF provider (e.g., `projects/123/locations/global/workloadIdentityPools/github-actions/providers/github`). |
| `BASE_URL` | (Optional) The production URL of the backend, used if auto-detection fails. |

### Pipeline Flow

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant GH as GitHub
    participant GA as GitHub Actions
    participant WIF as Workload Identity
    participant GCP as Google Cloud
    participant CR as Cloud Run

    Dev->>GH: Push code / Open PR
    GH->>GA: Trigger workflow

    rect rgb(200, 220, 240)
        Note over GA,GCP: Backend Deployment
        GA->>WIF: Request OIDC token
        WIF->>GCP: Verify & exchange token
        GCP-->>GA: Short-lived credentials
        GA->>GCP: Push Docker image to Artifact Registry
        GA->>CR: Deploy backend to Cloud Run
    end

    rect rgb(220, 240, 200)
        Note over GA,CR: Frontend Deployment
        GA->>GA: Build Angular app
        GA->>GCP: Push Docker image to Artifact Registry
        GA->>CR: Deploy frontend to Cloud Run
    end

    rect rgb(240, 230, 210)
        Note over GA,CR: AI Server Deployment
        GA->>GCP: Push AI server Docker image
        GA->>CR: Deploy cdp-ai-server
    end

    GA-->>GH: Report status
    GH-->>Dev: Show result
```

### 1. Production (`production-backend-deploy.yml`, `production-frontend-deploy.yml`, `deploy.yml`)
Production Cloud Run deploys are driven from `main` or by manual dispatch.

- **Backend deploy**: `production-backend-deploy.yml` runs on pushes to `main` that touch `backend/**`, or by manual dispatch. It deploys `cdp-server-prod`.
- **Frontend deploy**: `production-frontend-deploy.yml` runs on pushes to `main` that touch frontend, docs, package, or frontend build workflow files, or by manual dispatch. It builds the Angular app and VitePress docs into the `frontend-prod` image and deploys `frontend-prod`.
- **Full-stack manual deploy**: `deploy.yml` is manual dispatch only. It deploys the backend first, verifies health via `/api/v1/health`, then builds the frontend with the backend `baseUrl`, AI server URL, API keys, Google Maps key, and optional PostHog analytics and Sentry error reporting settings injected at compile time.
- **Verification**: Production backend deploys run smoke tests. Production frontend deploys verify both `/` and `/docs/` return `200`.

### 2. Pre (`pre-production-backend-deploy.yml` & `pre-production-frontend-deploy.yml`)
Two path-filtered workflows, mirroring the production pair. Triggered on pushes to `develop` (and temporarily `feat/pre-pipeline`), or by manual dispatch.
- **Backend**: `backend/**` changes trigger a `cdp-server-pre` deploy. Migrations run `alembic upgrade head` against `aae-pre` via the `cdp-migrate-pre` Cloud Run job before the backend deploys. A failed migration stops the deploy.
- **Frontend**: `frontend/**`, `client/**` and `docs/**` changes build `frontend-pre` against the resolved backend URL. Docs build into the frontend artifact, so docs changes rebuild the frontend but not the backend.
- **URLs**: Cloud Run URLs are derived from service name, project and region, so they stay the same across deploys:
- **URLs**: Cloud Run URLs are derived from service name, project and region, so they stay the same across deploys:
  - Frontend: `https://frontend-pre-pbybuiwoxq-uc.a.run.app`
  - Backend: `https://cdp-server-pre-pbybuiwoxq-uc.a.run.app`
- **Database**: Nothing in CI empties or reseeds `aae-pre`.

### 3. PR Previews (`backend-deploy.yml` & `frontend-preview.yml`)
Triggered on **pull request** updates.
- **Frontend previews**: Each frontend PR gets a readable, unique frontend service name (`frontend-preview-{SANITISED_TITLE}-pr-{NUMBER}`). It uses the matching backend preview when one exists, otherwise it builds against the shared `cdp-server-dev` backend deployed from `main`.
- **Backend previews**: Backend PRs get a readable, unique backend service name (`cdp-server-preview-{SANITISED_TITLE}-pr-{NUMBER}`) when backend code or backend deployment workflow files change. Preview names are limited to 49 characters to meet Cloud Run's service-name limit.
- **Database**: Uses the `development` database and secrets.
- **Title changes**: Editing a PR title deploys a newly named preview. Earlier URLs remain available so existing frontend builds and circulated links do not break.
- **Cleanup**: Previews are labelled by PR number and component, then all services for that PR (including earlier title variants) are automatically deleted when the PR is closed.

### 4. AI Server (`ai-server-deploy.yml`)
Triggered on pushes to `main` or `production` that touch `ai-server/**`, excluding prompt-only edits to `app/prompts/system_prompt.md`.
- **Runtime**: Deploys the shared `cdp-ai-server` Cloud Run service.
- **Prompt source**: The deployed service reads `SYSTEM_PROMPT` from a stable Gist URL and refreshes it after `SYSTEM_PROMPT_CACHE_SECONDS`.
- **Frontend contract**: The Angular app calls `/v1/chat/completions` and `/v1/suggest-follow-ups` on this service directly.

---

## 🔍 Troubleshooting

### "Env var type" deployment error
If switching from a Secret Manager reference to a plain string (or vice-versa), Cloud Run may fail to update.
**Fix**: Delete the service and redeploy:
```bash
gcloud run services delete [SERVICE_NAME] --region us-central1
```

### Permission Denied (WIF)
Ensure the repository path in the IAM binding matches exactly: `CDPworldwide/cdp-adapt-ex`.

### Frontend connecting to wrong backend
The frontend build injects the backend URL at compile time. Ensure the `deploy-backend` job in `deploy.yml` finishes successfully and outputs the correct URL to the `deploy-frontend` job.
