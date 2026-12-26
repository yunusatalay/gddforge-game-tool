# GDDForge

**English** · [Türkçe](README.tr.md)

[![CI](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-gddforge.yunusatalay.com-f5a524)](https://gddforge.yunusatalay.com/)

GDDForge helps you write a **Game Design Document (GDD)**. Fill it in with a 9-step wizard, or let an AI ask you questions and fill it in as you chat. When you're done, export it as **PDF, DOCX, Markdown or JSON**. The interface is available in English and Turkish.

**Try it:** [gddforge.yunusatalay.com](https://gddforge.yunusatalay.com/)

https://github.com/user-attachments/assets/24b13d6e-5127-4c96-863d-099e20b83da8

- **No server, no account.** GDDForge is a static website that runs entirely in your browser. Your draft is saved only in your browser.
- **AI is optional.** The wizard and every export work without AI. If you want AI help (chat mode, drafting, similar games), connect a free key from Google Gemini, OpenRouter or Groq, or run a model on your own computer with Ollama.
- **Automatic failover.** You can connect several AI providers. When one hits its limit, the next one takes over.
- **Open source** under the [MIT license](LICENSE).

![A short tour: start the wizard, name the game and pick a genre, write the vision and add a suggestion, then reach the review step to download the PDF](docs/images/tour-en.gif)

## Contents

- [Features](#features)
- [Getting started](#getting-started)
- [Connecting AI](#connecting-ai)
- [Privacy](#privacy)
- [Running locally](#running-locally)
- [Deploy your own copy](#deploy-your-own-copy)
- [How it works](#how-it-works)
- [Roadmap](#roadmap)
- [Contributing and security](#contributing-and-security)
- [License](#license)

## Features

| | |
|---|---|
| **9-step wizard** | Game info, vision, mechanics, story, characters, scenes, interface, goals and tech (engine, platforms, audience), and a final review. The vision, mechanics, story, interface and goals steps offer ready-made suggestions in your language, ranked by what you have already written; a click adds one to your text, and "Show others" brings new ones. Only the name and genre are required (pick Other to name your own); an empty step skips in one click. The cursor starts in each step's field, Ctrl+Enter moves on, Enter adds a row in the character and scene lists (pasting several lines adds several rows), and a "Saved automatically" mark shows the draft is kept in this browser. |
| **Chat mode** | Describe your idea in your own words. The AI asks follow-up questions and fills in the document as you talk. Didn't like a change? **Undo last AI change** puts the document back. The conversation is saved, so a reload doesn't lose it. |
| **AI co-writer** | Ask the AI to draft or improve any of the long text fields. You review the draft before it is applied. |
| **Similar games** | See existing games with a similar idea, for inspiration and positioning. |
| **Export and import** | Download a ready-to-share PDF or DOCX with a cover page, a linked table of contents and page numbers, or Markdown for GitHub, Notion or Obsidian. Save the draft as JSON and open it again later, on any device. The start page also opens a finished sample document to look at. |
| **Bilingual** | English and Turkish interface and exports. |

![The wizard with live document preview](docs/images/wizard-en.png)

![Export options: PDF, DOCX, Markdown and JSON](docs/images/export-en.png)

![The exported PDF: the cover and two content pages](docs/images/pdf-export-en.png)

## Getting started

1. Open the app and choose **Step by step** to go through the wizard, or **By chatting** to talk it through with AI.
2. Your progress is saved automatically in your browser. Click the **GDDForge** logo any time to go back to the main menu; your draft stays, and **Continue** picks up where you left off.
3. On the last step, download your document.

No sign-up is needed. To use AI features, connect a provider first (below).

## Connecting AI

The quickest way: pick **By chatting** on the main menu. If no AI is connected yet, GDDForge asks for one right away: open the Google AI Studio key page, create a free key, paste it and press **Connect and start**. The key is tested before it is saved.

![Quick AI setup when starting Chat](docs/images/quick-connect-en.png)

You can also click **Connect AI** at the top right (it shows the provider's name once one is connected) and paste a key there. GDDForge recognizes Gemini (`AQ.…`, or `AIza…` for older keys), Groq (`gsk_…`) and OpenRouter (`sk-or-…`) keys and tests them as soon as you paste. For a local model, use **Add Ollama** below the key field. For several providers in a row, a different model or **Only use AI running on this computer**, open **Advanced** in the same window.

![AI settings: where to get a key, the key field and Ollama](docs/images/ai-settings-en.png)

| Provider | Cost | Where to get a key |
|---|---|---|
| Google Gemini | Free tier available | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| OpenRouter | Free models with daily limits; the default picks one for you | [openrouter.ai/keys](https://openrouter.ai/keys) |
| Groq | Free tier available | [console.groq.com/keys](https://console.groq.com/keys) |
| Ollama | Free, runs on your own computer | No key needed |
| Custom | Any OpenAI-compatible endpoint | Depends on the endpoint |

Providers are tried **in the order you set**. If one is rate limited, out of quota, rejects its key or doesn't answer, it is paused for a while and the next one is used. If none of them work, the wizard falls back to its built-in suggestions, so you can keep writing; chat mode needs a working provider.

```mermaid
flowchart LR
    A[AI request] --> B{Next provider<br/>in your order}
    B -->|paused| B
    B --> C[Send request]
    C -->|answer| D[Show result]
    C -->|"limit, quota, bad key,<br/>no answer"| E[Pause this provider]
    E --> B
    B -->|none left| F[Built-in suggestions]
```

### Using Ollama (fully local)

Install [Ollama](https://ollama.com) and download a model:

```bash
ollama pull llama3.2
```

If you run GDDForge locally (`npm run dev`), it works right away. To connect from a hosted copy of GDDForge, Ollama must allow requests from that site's address. If Ollama is already running, quit it first from its icon in the system tray or menu bar; otherwise the setting has no effect. For the official copy:

```powershell
# Windows (PowerShell)
$env:OLLAMA_ORIGINS = "https://gddforge.yunusatalay.com"; ollama serve
```

```bash
# macOS / Linux
OLLAMA_ORIGINS="https://gddforge.yunusatalay.com" ollama serve
```

If Ollama runs as a Linux service, run `sudo systemctl edit ollama.service` instead, add the lines `[Service]` and `Environment="OLLAMA_ORIGINS=https://gddforge.yunusatalay.com"`, then run `sudo systemctl restart ollama`.

For a copy hosted elsewhere, use its address instead. On a `https://<user>.github.io` or `https://<group>.gitlab.io` copy, every Pages site of that account or group shares the address, so only allow it while you are using GDDForge, or run GDDForge locally.

The first time a hosted copy talks to Ollama, Chrome and Edge ask whether the site may access other apps and services on this device (older versions: devices on your local network). Choose **Allow**; if you block it, GDDForge can't reach Ollama until you allow it again in the site settings.

## Privacy

- There is **no GDDForge server**. Nothing you write is sent to us.
- Your draft, chat history, settings and API keys are stored **only in your browser** (localStorage). Clearing your browser data removes them.
- AI requests go **directly from your browser to the provider you chose**. Your key is sent only to that provider.
- Free AI tiers may use what you send to improve their services, depending on the provider's terms. For confidential projects, use Ollama and turn on **Only use AI running on this computer** in the AI settings. Otherwise, if Ollama is off, failover sends your text to the next provider in your list.
- Your API key is stored in your browser in plain text, like any setting. Don't connect keys on a shared or public computer, and use keys with spending limits.

The in-app **Your data and privacy** dialog lists exactly what is stored.

## Running locally

You need [Node.js](https://nodejs.org) 24.15 or newer.

```bash
npm install
npm run dev        # http://localhost:8080
```

Other commands:

```bash
npm test           # unit tests
npm run lint       # ESLint
npm run build      # production build in dist/
npm run preview    # serve the production build
```

No environment variables or secrets are needed.

## Deploy your own copy

The official copy runs on Cloudflare Pages at `https://gddforge.yunusatalay.com`, built straight from this repository.

### Cloudflare Pages

1. Fork this repository.
2. In the Cloudflare dashboard, open **Workers & Pages → Create application**, choose **Get started** next to Pages at the bottom, then **Import an existing Git repository**, and pick your fork.
3. Use these build settings:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `24` (the build needs Node 24.15 or newer)
4. Save and deploy. Every push to the production branch deploys again.
5. Optional: under **Custom domains**, add a subdomain such as `gddforge.example.com`. Cloudflare creates the DNS record when the domain is on Cloudflare; otherwise add the CNAME record it shows you.

The build writes a `_headers` file next to the site. Cloudflare Pages reads it and sends the Content-Security-Policy as a real header, along with `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and long caching for the hashed files in `assets/`. Unknown paths get `404.html`, which is the app itself showing its "not found" page.

`index.html`, `robots.txt`, `sitemap.xml` and the exported documents point to the official address, `https://gddforge.yunusatalay.com`. To use your own, change `SITE_URL` in [`src/lib/site.ts`](src/lib/site.ts) (and `GITHUB_URL` if your fork should link to itself).

### Other static hosts

`dist/` is a plain static site, so any static host with https works; over plain http the app only runs on `localhost` (Netlify also reads `_headers`; elsewhere only the meta-tag CSP applies). If the site is served from a sub-path, as GitHub Pages does for project sites (`https://<user>.github.io/<repo>/`), build with that path in `BASE_PATH`, for example `BASE_PATH=/<repo>/ npm run build`. On Windows use PowerShell: `$env:BASE_PATH = "/<repo>/"; npm run build` (Git Bash rewrites the path).

### Why a dedicated (sub)domain

GDDForge keeps drafts, settings and API keys in localStorage, and browsers keep localStorage per origin. Every page on the same origin can read it. On a shared address such as `https://<user>.github.io` (GitHub Pages) or `https://<group>.gitlab.io` (GitLab Pages), all of that account's or group's Pages sites are one origin, so any of them could read the keys people saved in GDDForge. A domain or subdomain used only for GDDForge keeps them apart. (On a `github.io` or `gitlab.io` address GDDForge shows a warning on every visit, and keeps it in the AI settings.)

### Content Security Policy

The production build adds a Content-Security-Policy. It lets the page connect only to itself, the built-in AI providers and Ollama on `localhost`. A **custom** AI endpoint is therefore blocked on a hosted copy. To use one, host GDDForge yourself and add the endpoint's origin to [`src/lib/ai/csp.ts`](src/lib/ai/csp.ts). The build reads `connect-src` from that list, and the AI settings warn about an address it doesn't contain.

## How it works

```mermaid
flowchart TB
    subgraph Browser["Your browser"]
        UI["GDDForge (static site)"]
        LS[("localStorage:<br/>draft, settings, keys")]
        UI <--> LS
    end
    UI -->|"HTTPS, your key"| G[Google Gemini]
    UI -->|"HTTPS, your key"| O[OpenRouter]
    UI -->|"HTTPS, your key"| Q[Groq]
    UI -->|"HTTP, localhost"| L[Ollama on your computer]
    Host["Static host<br/>(Cloudflare Pages, Netlify...)"] -.->|"serves files only"| UI
```

The host only serves the files. All work happens in your browser.

For details on the code, see [docs/architecture.md](docs/architecture.md).

```
src/
├── lib/ai/          BYOK AI: provider presets, settings, request router
├── lib/             GDD types, draft storage, suggestions, PDF/DOCX/Markdown export, translations
├── components/      Chat mode, AI settings, preview, shared UI
├── components/wizard/  Wizard steps, navigation, validation
├── hooks/           Draft and AI settings state
└── pages/           Main page and 404
```

## Roadmap

Ideas for what comes next. Suggestions and pull requests are welcome. What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

- [ ] Richer document: per-scene descriptions, design pillars, core loop, scope and milestones
- [ ] Several projects side by side instead of a single draft

## Contributing and security

- Contributions are welcome. See [CONTRIBUTING.md](.github/CONTRIBUTING.md).
- Please report security issues privately, as described in [SECURITY.md](.github/SECURITY.md).
- Everyone taking part follows the [code of conduct](.github/CODE_OF_CONDUCT.md).

## License

GDDForge is released under the [MIT license](LICENSE).

The Noto Sans font used in PDF export (`public/fonts/`) is licensed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). The interface fonts, Figtree and Instrument Sans, are bundled from [Fontsource](https://fontsource.org) and are also licensed under the SIL Open Font License 1.1. Every build writes the licenses of all bundled packages to [`licenses.txt`](https://gddforge.yunusatalay.com/licenses.txt).
