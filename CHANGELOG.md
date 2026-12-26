# Changelog

**English** · [Türkçe](CHANGELOG.tr.md)

Notable changes to GDDForge. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html):

- **MAJOR** for changes that break saved work or how the app is used, such as a JSON format that older copies can't import, or a removed feature.
- **MINOR** for new features that keep everything else working.
- **PATCH** for fixes, wording and docs.

## [Unreleased]

## [2.1.6] - 2026-12-26

### Fixed

- Opening the AI settings, release notes or privacy window no longer draws two lines beside the text.

### Changed

- Dependencies updated, including TypeScript 6 and the interface fonts.
- The share image and the README trailer show the current app.

## [2.1.5] - 2026-12-24

### Fixed

**Your document**

- PDF: text after a tab, as in lists pasted from Word or Excel, no longer disappears. Signs the font lacks are written out (`→` as `->`), and characters that can't be printed are named in a notice.
- When the browser can't save the draft, a warning with a JSON download stays on screen instead of vanishing.
- Texts and list rows that don't fit are reported when you paste or import them. Numbers that belong to a name, as in "2. Bölüm", are kept.
- Markdown export keeps text that only looks like a link, and no longer runs lists, quotes and plain lines together.
- Line breaks made with Shift+Enter in Word no longer join two words.
- The preview shows the engine, platforms and audience even without a goals text.

**AI**

- Turning on "Only use AI running on this computer" while a key is being tested or a request is under way takes effect at once, and deleted keys stay deleted.
- Ollama models that run in Ollama's cloud no longer count as running on this computer.
- Each problem has its own message: usage limit, refused key, missing model, text too long, provider fault, no answer in time, answer cut off.
- AI drafts that don't fit are never cut, and replacing your text with a draft can be undone.
- "Try again" sends a request again unless a rate limit is running. Models on this computer get up to five minutes to answer.
- In Chat, the cursor returns after every reply, a message left without an answer goes back into the box, and a second tab no longer overwrites the conversation while idle.
- An answer full of blank lines can no longer freeze the page.

**Interface**

- Dialogs scroll on short phone screens, where two of them could not be closed.
- The AI key field has a visible border in the light theme.
- Keyboard focus returns to where it was when a dialog, menu or the co-writer closes, and AI replies are announced to screen readers.
- The top bar and the download menu fit the narrowest phones, and step 1 says what is missing.

### Changed

- Builds include `licenses.txt` with the licenses of the bundled packages.
- The README explains how to restart a running Ollama and that a hosted copy needs https.

## [2.1.4] - 2026-12-24

### Fixed

- Connecting a free AI key works again. Google's new keys (`AQ.…`) are recognized, and Groq and OpenRouter use current default models, since the old ones were shut down. Saved settings move to the new models by themselves.
- A refused key or a missing model is no longer reported as a usage limit, and a missing default model no longer blames the key.
- The AI co-writer now sees what the field already holds, so "make this shorter" works.
- In Chat, stopping a quick reply keeps the text you were typing, and "Try again" sends the quick reply again.
- AI suggestions and similar games work with models that can't call tools, such as some Ollama models.
- Connecting a cloud key while "Only use AI running on this computer" is on now says that the key isn't in use.
- Buttons are announced by the words they show, and the wizard has a page heading on phones.

### Changed

- The page is sent with `no-transform`, so Cloudflare no longer adds its analytics script. The security policy already blocked it from running.
- Dependencies updated, including Motion 15.

## [2.1.3] - 2026-12-06

### Changed

- Exports no longer list the example games of the chosen genre under "Similar games". The wizard still shows them, now labelled "Examples of the genre", as a hint only.
- The English name of the last section is "Technical Specifications", matching the Turkish one.
- The privacy dialog says the hosting service depends on where the copy runs, with Cloudflare Pages named for gddforge.yunusatalay.com.
- `Strict-Transport-Security` now includes `includeSubDomains`.
- New README screenshots and tour, showing the current interface.

### Added

- A code of conduct, in English and Turkish.

## [2.1.2] - 2026-12-06

### Fixed

- Typing into a field that is already full no longer cuts characters off its end; the field simply takes no more.
- In chat mode, a reply no longer duplicates a character or scene when the list has an empty row.
- The quick replies in chat (skip, clarify, finish) no longer clear what you were typing.
- Pressing Enter to confirm a word in a Japanese, Chinese or Korean input method no longer sends the chat message.
- A tab left open across an update now says to reload when PDF or Word download fails, instead of showing a generic error.
- If the page hits an unexpected error, it shows a reload button and says the draft is saved, instead of going blank.
- Letters pasted in decomposed form (common on macOS) are joined, so "Şehir" no longer becomes `S-ehir.pdf`.
- Emoji no longer print as empty boxes in the PDF; they are left out there and kept in Word and Markdown.
- The privacy dialog now lists every setting kept in the browser, including the theme and the draft id.

### Security

- Updated DOMPurify, a dependency of the PDF library, to 3.5.1. GDDForge never used the affected option, so the site was not exposed.

## [2.1.1] - 2026-12-01

### Changed

- The light theme has more contrast between surfaces: a slightly darker page, clearer borders and fields, darker text and fainter background blooms.

### Security

- Updated cross-spawn, a build-time dependency, to 7.1.2 to fix a command injection issue on Windows. The published site is not affected.

## [2.1.0] - 2026-12-01

### Added

- A light theme. It follows the system setting until you pick one with the sun/moon button in the top bar.

### Fixed

- Character names in the document preview no longer break letter by letter.
- The engine, platform and audience labels in the preview wrap as a whole on narrow screens.
- "(1–10)" in the scenes question stays on one line.

## [2.0.1] - 2026-12-01

### Fixed

- When no AI provider can be reached, the app now says so and names the likely causes, instead of saying every provider is at its limit. This covers Ollama when it isn't running, was started without `OLLAMA_ORIGINS`, or the browser's local network permission wasn't given.
- The Ollama card in the AI settings explains `OLLAMA_ORIGINS` and the browser's local network prompt.
- The last wizard step no longer says "at the last step you can download it".

### Changed

- The README names the start page buttons as the app shows them, and explains the local network prompt for Ollama.
- The README images and the share image show the current text.

## [2.0.0] - 2026-12-01

The first open-source release, rewritten as a static site that runs entirely in the browser, with no account and no backend.

### Added

- Two ways to write: the nine-step wizard, or a chat in which the AI asks the questions and fills in the document.
- Optional AI with your own key (Google Gemini, OpenRouter, Groq) or a local model through Ollama. Several providers can be chained, so the next one takes over when one hits its limit.
- Undo for the AI's last change in chat.
- Export to PDF (with a cover, a linked contents page and page numbers), Word, Markdown and JSON. JSON can be imported again.
- A finished sample document on the start page.

### Changed

- The draft and the AI keys are stored only in the browser. No cookies, no analytics.

### Removed

- The server-side AI and the newsletter signup of the 1.x hosted app.

## 1.x: the hosted app (retired)

Before 2.0.0, GDDForge was a hosted app with server-side AI. It was retired when 2.0.0 shipped, and its code is not part of this repository. These versions were first published as 1.0, 1.1 and 1.2; they are listed here with full version numbers.

### 1.2.0 - 2026-11-03

- The draft was saved automatically in the browser.
- AI features showed a message when they were unavailable, and paused briefly instead of for an hour when requests came too fast.
- Usage limits and input size checks for AI requests.

### 1.1.0 - 2026-06-23

- Brainstorm mode: a chat with AI while the document filled in live.
- Switching between wizard and brainstorm at any time.
- Release notes and a privacy notice inside the app.

### 1.0.0 - 2026-06-01

- The nine-step wizard with a live preview.
- Export to PDF and Word.
- AI suggestions and an inline AI helper.
- Turkish and English interface.

[Unreleased]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.6...HEAD
[2.1.6]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.5...v2.1.6
[2.1.5]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.4...v2.1.5
[2.1.4]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.3...v2.1.4
[2.1.3]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.2...v2.1.3
[2.1.2]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/yunusatalay/gddforge-game-tool/releases/tag/v2.0.0
