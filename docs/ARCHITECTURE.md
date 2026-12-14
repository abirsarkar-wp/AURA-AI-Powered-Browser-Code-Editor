# Architecture

AURA is a Next.js App Router application that combines authenticated project storage with an in-browser development runtime. The browser owns the interactive IDE; the Next.js server owns authentication, database access, template serialization, and AI proxy routes.

```mermaid
flowchart LR
  U[Browser] --> N[Next.js App Router]
  N --> A[Auth.js]
  A --> O[GitHub / Google OAuth]
  N --> P[Prisma Client]
  P --> M[(Postgres / Neon)]
  U --> W[WebContainer]
  W --> T[Starter template]
  W --> R[Dev server & iframe preview]
  U --> C[/api/chat and /api/code-completion]
  C --> L[OpenAI-compatible LLM · Groq]
```

## Request and state flow

- `app/dashboard/page.tsx` uses dashboard server actions to list and manage the signed-in user's `Playground` records.
- `app/playground/[id]/page.tsx` coordinates the explorer, Monaco editor, save commands, preview pane, and AI controls.
- `modules/playground/hooks/usePlayground.tsx` first reads the persisted `TemplateFile`; when absent it requests `GET /api/template/[id]`, which serializes the selected directory from `vibecode-starters/`.
- `SaveUpdatedCode` upserts the complete file-tree JSON into Postgres. File edits become persistent when a save operation runs; Ctrl+S is handled by the playground page.
- `modules/webcontainers/components/webcontainer-preview.tsx` mounts that tree into a WebContainer, runs `npm install`, chooses `dev`, `serve`, or `start` from the template's scripts, and renders the `server-ready` URL in an iframe.

## Important boundaries

WebContainer execution runs in the browser, not in the Next.js server process. The server does not execute user template code. The app runs on Cloudflare Workers, which have no project filesystem, so the template API serves starters from `lib/starters.json`, generated from `vibecode-starters/` by `npm run starters`.

The chat and completion API routes call an OpenAI-compatible provider through `lib/ai.ts` (Groq by default, or a local Ollama in development).
