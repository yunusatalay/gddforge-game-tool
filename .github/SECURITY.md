# Security policy

**English** · [Türkçe](SECURITY.tr.md)

## Reporting a vulnerability

Please **don't** open a public issue for a security problem. Report it privately instead: open the repository's **Security** tab and choose **Report a vulnerability**.

Include what you found, how to reproduce it, and what an attacker could do with it. You'll get a reply as soon as possible. Please give us reasonable time to fix the issue before you share it publicly.

Only the latest version on the `main` branch receives security fixes.

## How GDDForge handles your data

GDDForge is a static site with no backend.

- The GDD draft, app preferences and AI settings (including API keys) are stored only in the user's browser.
- AI requests go directly from the browser to the provider the user set up. A key is sent only to its own provider, as a Bearer token.
- Model output is treated as untrusted. It is shown as text (never as HTML), and structured output is filtered to known fields with length caps before it touches the document.
- Imported JSON files are size-limited and validated the same way.
- Production builds include a Content-Security-Policy that blocks inline and third-party scripts and limits network access to the page itself, the built-in AI providers and Ollama on localhost. The official copy on Cloudflare Pages also sends it as an HTTP header that forbids framing, together with `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`.

## Scope

In scope:

- XSS, or any way for document content, an imported JSON file or model output to run script
- Leaking a stored API key to anyone other than its provider
- Bypassing the Content-Security-Policy
- Problems in the build, the generated `_headers` file or the GitHub Actions workflows

Deployment note: the official copy runs on Cloudflare Pages at its own subdomain, `https://gddforge.yunusatalay.com`, so no other site shares its origin or its localStorage. A fork hosted on a shared address such as `https://<user>.github.io` or `https://<group>.gitlab.io` is different: every Pages site of that account or group is the same origin and could read the keys and drafts saved there. The app warns on every visit to a `github.io` or `gitlab.io` address and keeps the warning in the AI settings, and the README recommends a dedicated (sub)domain.

Out of scope:

- What an AI provider does with data the user chose to send it
- Attacks that need an already-compromised browser or device, or physical access to it
- Reading keys from the browser's own storage on the user's device (see the known limits in [docs/architecture.md](../docs/architecture.md#known-limits))
