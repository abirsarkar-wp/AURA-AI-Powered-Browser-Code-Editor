<p align="center"><img src="docs/assets/aura-architecture.svg" alt="AURA architecture" width="100%" /></p>

<p align="center">
  <a href="https://github.com/abirsarkar-wp/AURA-AI-Powered-Browser-Code-Editor"><img src="https://img.shields.io/badge/AURA-browser%20IDE-6366f1?style=for-the-badge" alt="AURA" /></a>
  <img src="https://img.shields.io/badge/Next.js-15.5-111827?style=for-the-badge&logo=nextdotjs" alt="Next.js 15.5" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6.19-2d3748?style=for-the-badge&logo=prisma" alt="Prisma 6.19" />
</p>

# AURA

**Live demo:** [aura.event-booking-api.workers.dev](https://aura.event-booking-api.workers.dev) (sign in with GitHub)

### AI-Powered Browser Code Editor

Code, run, preview, and manage multi-framework projects from a browser workspace. AURA combines a Next.js application, Auth.js authentication, Postgres (Neon) persistence, Monaco, xterm.js, and StackBlitz WebContainers. The checked-in starters initialize React, Next.js, Express, Vue, Hono, and Angular playgrounds.

> Status: editor, templates, persistence, WebContainer workflow and AI are implemented. Deployed on Cloudflare Workers via OpenNext; AI uses any OpenAI-compatible API (Groq by default).

## Contents

- [Capabilities](#capabilities)
- [Architecture](#architecture)
- [Framework templates](#framework-templates)
- [Quick start](#quick-start)
- [Environment](#environment)
- [How it works](#how-it-works)
- [API inventory](#api-inventory)
- [Documentation](#documentation)

## Capabilities

| Area | Implementation | Status |
| --- | --- | --- |
| Browser IDE | Monaco editor, multi-file tabs, explorer, create/rename/delete, Ctrl+S and save-all | Implemented |
| Project workspace | Per-user dashboard, create/edit/delete/duplicate and star playgrounds | Implemented |
| Live runtime | WebContainer mount, `npm install`, terminal output, dev-server preview | Implemented |
| Templates | React TS, Next.js, Express, Vue, Hono, Angular starters in the repository | Implemented |
| Identity | GitHub and Google OAuth via Auth.js + Prisma Adapter | Implemented |
| Persistence | Postgres (Neon) projects and serialized template-file tree | Implemented |
| AI chat | OpenAI-compatible chat API (Groq default) with client-side history | Implemented |
| Inline suggestions | Active-file context sent to the same AI provider | Implemented |

## Architecture

```mermaid
flowchart LR
  B[Browser workspace\nMonaco · xterm · React UI] --> N[Next.js 15 App Router]
  N --> AU[Auth.js]
  AU --> OP[GitHub / Google OAuth]
  N --> PR[Prisma]
  PR --> DB[(Postgres / Neon)]
  B --> WC[StackBlitz WebContainer]
  WC --> ST[Starter template filesystem]
  WC --> PV[Framework dev server / preview]
  B --> AI[Chat & completion API]
  AI --> OL[OpenAI-compatible LLM · Groq]
```

The browser loads a playground's persisted file tree or asks `GET /api/template/[id]` for a selected starter (bundled at build time into `lib/starters.json`). It mounts that tree in a WebContainer, installs dependencies, then selects `dev`, `serve`, or `start` from the template `package.json`. The `server-ready` event supplies the iframe preview URL. Read [Architecture](docs/ARCHITECTURE.md) and [WebContainers](docs/WEBCONTAINERS.md) for the execution flow.

## Framework templates

| Framework | Starter directory | Language | Preview command |
| --- | --- | --- | --- |
| React + TypeScript | `vibecode-starters/react-ts` | TypeScript | `npm run start` |
| Next.js | `vibecode-starters/nextjs-new` | TypeScript | `npm run dev` |
| Express.js | `vibecode-starters/express-simple` | JavaScript | `npm run start` |
| Vue | `vibecode-starters/vue` | JavaScript / Vue | `npm run serve` |
| Hono | `vibecode-starters/hono-nodejs-starter` | TypeScript | `npm run dev` |
| Angular | `vibecode-starters/angular` | TypeScript | `npm run start` |

The preview component checks scripts in this order: `dev`, `serve`, then `start`. These starters are the source for `lib/starters.json`; after editing one, run `npm run starters`.

## Quick start

### Prerequisites

Node.js compatible with the checked-in lockfile, npm, a Postgres database (a free [Neon](https://neon.tech) project works), and OAuth apps are required. For AI, set `AI_API_KEY` (free key at [console.groq.com](https://console.groq.com)), or point `AI_BASE_URL` at a local Ollama (`http://localhost:11434/v1`).

```bash
git clone https://github.com/abirsarkar-wp/AURA-AI-Powered-Browser-Code-Editor.git
cd AURA-AI-Powered-Browser-Code-Editor
npm ci
copy .env.example .env
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000`. Local OAuth callbacks:

```text
http://localhost:3000/api/auth/callback/github
http://localhost:3000/api/auth/callback/google
```

Use the equivalent HTTPS base URL for a deployment.

## Environment

Copy [`.env.example`](.env.example); it contains placeholders only.

| Variable | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Prisma/Postgres | Neon direct connection string (host without `-pooler`). |
| `AUTH_SECRET` | Auth.js | Generate a unique long random value. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth | OAuth app credentials. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth (optional) | OAuth client credentials. The Google button only appears when these are set. |
| `AI_API_KEY` | AI chat + completion | Key for the OpenAI-compatible provider. Optional `AI_BASE_URL`, `AI_MODEL`. |

Never commit `.env` files, credentials, access tokens, or database URLs. `.gitignore` permits only `.env.example`.

## How it works

### Authentication and persistence

```mermaid
sequenceDiagram
  participant U as User
  participant A as AURA
  participant O as OAuth provider
  participant M as Prisma / Postgres
  U->>A: Start sign-in
  A->>O: Authorize GitHub or Google
  O->>A: OAuth callback
  A->>M: Create user or link account
  A->>U: JWT-backed session
  U->>A: Create or open playground
  A->>M: Read/write Playground and TemplateFile
```

`auth.ts` uses the Prisma Adapter to create or link `User` and `Account` records. Middleware protects non-auth routes. A playground's latest file tree is persisted as JSON in a one-to-one `TemplateFile` record. See [Database design](docs/DATABASE.md).

### WebContainer lifecycle

```mermaid
flowchart LR
  A[Select template] --> B[Read or generate file tree]
  B --> C[WebContainer.boot]
  C --> D[Mount virtual filesystem]
  D --> E[npm install]
  E --> F[Run dev, serve, or start]
  F --> G[server-ready event]
  G --> H[Preview iframe]
```

Saving an editor file updates the tree, persists it, and writes it into the active WebContainer filesystem. The terminal is xterm.js connected to the same container.

### AI paths

`POST /api/chat` accepts a message and browser-held history. `POST /api/code-completion` accepts active-file content, cursor position, and filename; it extracts a context window and returns insertion text. Both make non-streaming calls through `lib/ai.ts` to an OpenAI-compatible API (Groq `openai/gpt-oss-120b` by default). The `ChatMessage` Prisma model is not currently written by the chat UI/route. Details: [AI integration](docs/AI_INTEGRATION.md).

## API inventory

| Method | Route | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/auth/[...nextauth]` | Auth.js OAuth handlers. |
| `GET` | `/api/template/[id]` | Returns a selected playground starter's serializable file tree. |
| `POST` | `/api/chat` | Accepts `{ message, history }`; returns `{ response, timestamp }`. |
| `POST` | `/api/code-completion` | Accepts file/cursor metadata; returns a suggestion and context metadata. |

Server actions under `modules/dashboard/actions/index.ts` handle dashboard CRUD and starring. `modules/playground/actions/index.ts` loads a project and upserts the file tree.

## Project structure

```text
app/                         App Router pages and API routes
components/                  Shared UI and providers
modules/auth/                Session helpers and auth components
modules/dashboard/           Project dashboard and server actions
modules/playground/          Editor, explorer, persistence, file-tree tools
modules/webcontainers/       Browser runtime, terminal, live preview
modules/ai-chat/             Chat interface
prisma/schema.prisma         Postgres data model
vibecode-starters/           Six required project starter templates
docs/                        Architecture and operational documentation
```

## Deploy to Cloudflare Workers

1. Create a free Postgres database at [neon.tech](https://neon.tech) and copy its direct connection string.
2. In Cloudflare → **Workers & Pages → Create → Import a repository**, pick this repo and set:
   - Build command: `npm run build:cf` (creates tables with `prisma db push`, then builds with OpenNext)
   - Deploy command: `npx opennextjs-cloudflare deploy`
3. Add every variable from `.env.example` under **Build → Variables and secrets** (the build needs `DATABASE_URL`) and under the Worker's **Settings → Variables and secrets** (runtime).
4. Add `https://<your-worker>.workers.dev/api/auth/callback/github` (and `/google`) to your OAuth apps.

`npm run preview` runs the app in the Workers runtime locally.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Authentication](docs/AUTHENTICATION.md)
- [Database design](docs/DATABASE.md)
- [WebContainers](docs/WEBCONTAINERS.md)
- [AI integration](docs/AI_INTEGRATION.md)
- [Development](docs/DEVELOPMENT.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

No verified screenshots are in this snapshot. Add real login, dashboard, playground, terminal, preview, and AI-chat captures under `docs/assets/screenshots/` from a configured environment.

## Contributing and security

Use `npm ci`, preserve the lockfile and starter folders, and do not commit generated output or secrets. Validate relevant build/type/Prisma checks before a pull request. This repository does not currently declare a project license; do not imply one without an explicit license file. StackBlitz WebContainers are used for browser execution; retain existing attribution files in `vibecode-starters/` when changing templates.
