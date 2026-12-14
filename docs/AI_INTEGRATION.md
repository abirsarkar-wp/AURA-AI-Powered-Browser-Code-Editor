# AI integration

AURA contains two non-streaming AI pathways. Both call `chatCompletion` in `lib/ai.ts`, which posts to any OpenAI-compatible `/chat/completions` endpoint. Configure it with `AI_API_KEY`, and optionally `AI_BASE_URL` (default `https://api.groq.com/openai/v1`) and `AI_MODEL` (default `openai/gpt-oss-120b`). A local Ollama works with `AI_BASE_URL=http://localhost:11434/v1`.

| Path | Client | Behaviour |
| --- | --- | --- |
| Chat | `modules/ai-chat/components/ai-chat-sidebarpanel.tsx` | Sends a user message plus up to ten previous messages to `POST /api/chat`; the route prepends a coding-assistant system prompt. |
| Completion | `modules/playground/hooks/useAISuggestion.tsx` and `playground-editor.tsx` | Sends the active editor content, cursor position, filename, and suggestion type to `POST /api/code-completion`. The route extracts ±10 lines, detects basic language/framework patterns, builds a prompt, and returns insertion text. |

```mermaid
flowchart LR
  E[Active editor] --> K[Context extraction]
  K --> R[/api/code-completion]
  C[Chat sidebar] --> H[/api/chat]
  R --> O[OpenAI-compatible LLM · Groq]
  H --> O
  O --> R
  O --> H
```

Responses are JSON, not streamed. The completion route returns a fallback comment when its AI request fails. Chat returns a 500 response on provider failure. The UI has model-selection controls, but the server uses the model set by `AI_MODEL`, and chat history is browser state rather than `ChatMessage` persistence.

Both routes require a signed-in user and are rate limited per user (30 calls per minute across chat and completion) by the `AI_LIMITER` Workers rate-limit binding in `wrangler.jsonc`, enforced in `lib/ai-guard.ts`. Over the limit they return HTTP 429. Outside Cloudflare (plain `next dev`) the binding is absent and no limit applies.
