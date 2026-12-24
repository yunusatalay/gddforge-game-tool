# Architecture

**English** · [Türkçe](architecture.tr.md)

This page is for contributors. It explains how GDDForge is put together and why.

## Overview

GDDForge is a single-page app built with **Vite, React 19, TypeScript, Tailwind CSS 4 and shadcn/ui** (Radix primitives). There is no backend: the build output is a set of static files, and all logic runs in the browser.

```mermaid
flowchart TB
    subgraph UI["UI (src/components, src/pages)"]
        Index[pages/Index.tsx]
        Wizard[components/wizard/*]
        ChatUI[ChatMode]
        Settings[AiSettingsDialog]
    end
    subgraph Tasks["AI tasks (src/lib)"]
        Sugg[aiSuggestions.ts]
        Chat[aiChat.ts]
        ChatTask[chatMode.ts]
        Similar[similarGames.ts]
    end
    subgraph AI["AI layer (src/lib/ai)"]
        Client[client.ts<br/>router, cooldowns]
        Store[settings.ts]
        Presets[providers.ts]
    end
    Data[gddStorage.ts<br/>draft, JSON import/export]
    Docs[docGenerators.ts<br/>PDF, DOCX]
    Offline[suggestions.ts<br/>built-in lists]

    Index --> Wizard & ChatUI
    Wizard --> Sugg & Chat & Similar
    ChatUI --> ChatTask
    Settings --> Store & Client
    Sugg & Chat & ChatTask & Similar --> Client
    Sugg --> Offline
    Client --> Store --> Presets
    Index --> Data
    Wizard & ChatUI --> Docs
```

## Folders

| Path | Contents |
|---|---|
| `src/pages/` | `Index.tsx` (app shell: mode, step, draft state) and `NotFound.tsx` |
| `src/components/wizard/` | Wizard steps, navigation, validation, JSON import (the shared top bar is `src/components/AppBar.tsx`) |
| `src/components/` | Chat mode (`ChatMode`), AI settings dialog, inline AI draft, similar games, preview, privacy and changelog dialogs |
| `src/components/ui/` | The shadcn/ui components that are actually used |
| `src/lib/ai/` | Provider presets, AI settings storage, request router |
| `src/lib/` | GDD types, draft storage, AI task modules, built-in suggestions, PDF/DOCX/Markdown export, translations (`i18n.ts`) |
| `src/test/` | Vitest unit tests |
| `public/fonts/` | Noto Sans for PDF export, with its license |

## Data and storage

Everything is stored in the browser. Keys are namespaced with `gddforge:`.

| Storage | Key | Contents |
|---|---|---|
| localStorage | `gddforge:draft:v1` | The GDD draft |
| localStorage | `gddforge:mode` | Wizard, Chat or the start page |
| localStorage | `gddforge:last-work-mode` | What **Continue** opens |
| localStorage | `gddforge:doc-id` | Draft identity: ties the saved chat to its draft and keeps open tabs in sync |
| localStorage | `gddforge:lang` | Interface language |
| localStorage | `gddforge:theme` | Light or dark theme, once chosen (until then the system setting decides) |
| localStorage | `gddforge:preview-hidden` | Whether the wizard preview is hidden |
| localStorage | `gddforge:ai:v1` | AI connections, **including API keys**, and the "local only" switch |
| localStorage | `gddforge:sugg:*` | AI suggestion cache (7 days; cleared by "Start over") |
| localStorage | `gddforge:chat:v1` | Chat conversation (last 60 messages; cleared by "Start over" and by importing JSON) |
| sessionStorage | `gddforge:ai:cooldown` | Which connections are paused, and until when |

`sanitizeGdd` validates everything read from storage or imported from JSON: unknown fields are dropped, strings are length-capped, and duplicate ids are replaced. `parseGddJson` rejects files over 1 MB.

## AI layer

### Providers

`providers.ts` holds presets for Google Gemini, OpenRouter, Groq, Ollama and a custom endpoint. All of them speak the **OpenAI-compatible** `/chat/completions` API, so there is one code path for every provider. Each preset was checked to accept browser CORS requests, and to expose error bodies to the page.

### Router

`requestCompletion` in `client.ts` tries the usable connections in the user's order:

```mermaid
sequenceDiagram
    participant T as AI task
    participant R as Router (client.ts)
    participant P1 as Provider 1
    participant P2 as Provider 2
    T->>R: requestCompletion(body)
    R->>R: skip connections on cooldown
    R->>P1: POST /chat/completions
    P1-->>R: 429 (retryDelay 40s)
    R->>R: pause Provider 1 for 40s
    R->>P2: POST /chat/completions
    P2-->>R: 200 OK
    R-->>T: response
```

| Failure | Cooldown |
|---|---|
| Rate limited (429) | Provider's `retryDelay` if given, else 1 minute |
| Daily quota used up (429 with a quota message) | Provider's delay if given, else 60 minutes |
| Payment required (402) or over budget (403 that says so) | 60 minutes |
| Key rejected (401, 403 unless the message was moderated, or Gemini's 400 "API key not valid") | 60 minutes |
| Model not found (404) | 60 minutes; 1 minute for a model on this computer |
| Free models ruled out by the account's privacy settings (OpenRouter's 404) | 1 minute |
| Server error (5xx) | 30 seconds |
| Network error or timeout | 1 minute |

Cooldowns are capped at 60 minutes and kept in sessionStorage, so they reset when the tab closes.

Other details:

- **Relaxed retry.** If a provider returns 400 for a request that used optional features (`tool_choice`, `response_format`, `reasoning_effort`), the router retries once with `tool_choice` set to `auto` and without `response_format` and `reasoning_effort`. If the error says the model can't call tools, `tools` is dropped as well; the prompts also ask for plain JSON.
- **`Retry-After` is usually not readable** from the browser, because most providers don't expose it through CORS. The router uses it when it can, and otherwise reads Gemini's `retryDelay` from the JSON error body.
- **Passing faults.** When server errors, timeouts or an unreachable server have paused every connection, a request the user makes tries them again, after the healthy ones; background requests don't. With nothing else left, a refused key or used-up day is asked again too.
- **Errors in 200 answers.** OpenRouter reports faults during generation inside a 200 body or stream. Whole answers with an error move on to the next provider; a stream that breaks shows its error.
- **Settings win.** Before each send the router checks that the connection is still in `usableProviders()`, so turning on "local only" stops a failover that is under way.
- **Limits.** Each request times out after 60 seconds by default, or 5 minutes for a model on this computer. Responses are capped at 200,000 characters, and streams at 60,000 characters or 3 minutes.
- **Logs never contain keys.** Error text is redacted and shortened before it is written to the console.
- When every connection fails, the router throws an `AiError`. Its kind names the problem (`exhausted`, `rejected`, `too_long`, `server`, `timeout`, `unreachable`), and `errorText.ts` turns it into the message. Each task catches it and falls back: suggestions come from `suggestions.ts`, and the UI shows a "Connect AI" button.

### Tasks

| Module | What it does | Output handling |
|---|---|---|
| `aiSuggestions.ts` | Suggestion chips for a field | List filtered by length and count, cached for 7 days |
| `aiChat.ts` | Streaming co-writer | Draft extracted from a fenced block, shown for review |
| `chatMode.ts` | Chat turn: reply plus document updates | JSON parsed, `sanitizeUpdates` keeps only known fields with length caps |
| `similarGames.ts` | Similar existing games | List filtered and capped |

All model output is treated as **untrusted**: it is rendered as text (never as HTML) and filtered before it touches the document.

## Build and deploy

- The official copy is built and served by Cloudflare Pages from this repository (`npm run build`, output `dist`).
- `vite.config.ts` reads `BASE_PATH` (default `/`) for the Vite `base`. It stays `/` on Cloudflare Pages; a fork served from a sub-path, such as `<user>.github.io/<repo>/`, sets it when building. The app compares the address with `import.meta.env.BASE_URL` to tell its one page from "not found", and fonts are fetched relative to it.
- A small build-only plugin injects the **Content-Security-Policy** meta tag, writes `dist/_headers` and copies `index.html` to `404.html`, which static hosts serve for unknown paths. The CSP is defined once, in `src/lib/securityHeaders.ts`. `_headers` sends it as a header with `frame-ancestors 'none'` added (a meta tag can't carry that directive), plus `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, a year of immutable caching for `assets/*` and `no-cache, no-transform` for the page (`no-transform` keeps Cloudflare from adding its analytics script). On hosts that ignore `_headers`, `src/main.tsx` still refuses to run inside another site's frame.
- `docGenerators.ts` (PDF and DOCX) is loaded lazily, so it doesn't weigh down the first page load.
- CI (`.github/workflows/ci.yml`) runs lint, type check, tests, build and `npm audit` on pushes to `main` and on every pull request.
- Actions are pinned to commit SHAs, and the workflow can only read the repository.

## Known limits

- **API keys live in localStorage in plain text.** Any script running on the page could read them. The strict CSP (no inline or third-party scripts) and rendering model output as text reduce that risk, but users should still use keys with spending limits and avoid shared computers.
- **Shared origin on GitHub and GitLab Pages.** Every site under `https://<user>.github.io` (or `https://<group>.gitlab.io`) is the same origin and shares localStorage. A fork hosted there should move to an origin of its own, such as a dedicated (sub)domain like the one the official copy uses on Cloudflare Pages.
- **Failover and privacy.** Failover sends the same text to the next provider in the list. The "local only" switch (`localOnly` in `settings.ts`) limits `usableProviders` to localhost endpoints, so text never reaches a cloud provider. Ollama models whose name ends in `cloud` run on Ollama's servers, so they are left out too.
- **Custom endpoints and the CSP.** The hosted build only allows the built-in providers and Ollama on localhost. Custom endpoints need a self-hosted build with the origin added to `src/lib/ai/csp.ts`, which `src/lib/securityHeaders.ts` turns into `connect-src`.
- **Ollama from a hosted copy** needs `OLLAMA_ORIGINS`. On GitHub Pages that origin (`https://<user>.github.io`) is shared by every Pages site of that user.
- **Model names change.** Free model names, especially on OpenRouter, are retired from time to time. OpenRouter's default is its own free router for that reason. When another default goes, change `model` in `providers.ts` and add the old id to `retiredModels`, which moves saved settings along. Users can pick another model in settings with "Load models".
- **Provider option support varies.** Gemini's OpenAI-compatible endpoint doesn't support every option. The relaxed retry covers this, at the cost of one extra request.

## Tests

```bash
npm test
```

Tests live in `src/test/` and cover the router (failover, cooldowns, error classification, relaxed retry, response caps), AI task parsing and sanitizing, JSON import/export, and draft storage. Network calls are mocked: tests never contact a real provider.
