# Contributing

**English** · [Türkçe](CONTRIBUTING.tr.md)

Thanks for your interest in GDDForge!

## Setup

You need [Node.js](https://nodejs.org) 24.15 or newer.

```bash
npm install
npm run dev        # http://localhost:8080
```

No environment variables or secrets are needed. To try AI features, connect a free key with the app's **Connect AI** button.

## Before you open a pull request

Make sure these pass. CI runs the same checks.

```bash
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.node.json --noEmit
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

## Guidelines

- **Keep it serverless.** GDDForge must stay a static site: no backend, no analytics, no tracking.
- **AI stays optional.** The wizard and exports must work without an AI connection, and AI features must fail gracefully. Send AI calls through `src/lib/ai/client.ts` (`requestCompletion` or `completeJson`) so failover and cooldowns apply, and handle `AiError` with a fallback.
- **Treat model output as untrusted.** Render it as text, never as HTML. Filter structured output down to known fields with length caps (see `sanitizeUpdates` in `src/lib/chatMode.ts`).
- **Both languages.** User-facing text needs Turkish and English (`src/lib/i18n.ts`).
- **Adding an AI provider?** Add a preset in `src/lib/ai/providers.ts`, check that the endpoint accepts browser CORS requests, and add its origin to `src/lib/ai/csp.ts` (the build's `connect-src` comes from that list).
- **Never commit secrets.** API keys belong in the browser's AI settings, never in code, tests or screenshots.
- **Keep pull requests small** and focused, with a clear description. Add tests for logic changes and screenshots for UI changes.

[docs/architecture.md](../docs/architecture.md) explains how the code fits together.

## Versions and releases

GDDForge uses [Semantic Versioning](https://semver.org): MAJOR for changes that break saved work or how the app is used, MINOR for new features, PATCH for fixes and wording. Add a line for your change under **Unreleased** in [CHANGELOG.md](../CHANGELOG.md) and [CHANGELOG.tr.md](../CHANGELOG.tr.md).

A release moves those lines under a new version heading. The same version and date also go in `package.json` (`npm version <x.y.z> --no-git-tag-version`) and as a new entry at the top of `src/lib/changelog.ts`, which the app shows. A test checks that they agree. The tag is `v<x.y.z>` on `main`.

## Reporting bugs and ideas

Use the issue templates, and keep to the [code of conduct](CODE_OF_CONDUCT.md). For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

By contributing, you agree that your contribution is licensed under the [MIT license](../LICENSE).
