# Contributing

**English** · [Türkçe](#katkı-verme)

Thanks for your interest in GDDForge!

## Setup

You need [Node.js](https://nodejs.org) 24.15 or newer.

```bash
npm install
npm run dev        # http://localhost:8080
```

No environment variables or secrets are needed. To try AI features, connect a free key in the app's **AI** settings.

## Before you open a pull request

Make sure these pass. CI runs the same checks.

```bash
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm test
npm run build
```

## Guidelines

- **Keep it serverless.** GDDForge must stay a static site: no backend, no analytics, no tracking.
- **AI stays optional.** The wizard and exports must work without an AI connection, and AI features must fail gracefully. Send AI calls through `src/lib/ai/client.ts` (`requestCompletion` or `completeJson`) so failover and cooldowns apply, and handle `AiError` with a fallback.
- **Treat model output as untrusted.** Render it as text, never as HTML. Filter structured output down to known fields with length caps (see `sanitizeUpdates` in `src/lib/chatMode.ts`).
- **Both languages.** User-facing text needs Turkish and English (`src/lib/i18n.ts`).
- **Adding an AI provider?** Add a preset in `src/lib/ai/providers.ts`, check that the endpoint accepts browser CORS requests, and add its origin to `src/lib/ai/csp.ts` (the build's `connect-src` comes from that list).
- **Never commit secrets.** API keys belong in the browser's AI settings, never in code, tests or screenshots.
- **Keep pull requests small** and focused, with a clear description. Add tests for logic changes and screenshots for UI changes.

[docs/architecture.md](docs/architecture.md) explains how the code fits together.

## Reporting bugs and ideas

Use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

By contributing, you agree that your contribution is licensed under the [MIT license](LICENSE).

---

# Katkı verme

[English](#contributing) · **Türkçe**

GDDForge'a ilgin için teşekkürler!

## Kurulum

[Node.js](https://nodejs.org) 24.15 ya da daha yeni bir sürüm gerekir.

```bash
npm install
npm run dev        # http://localhost:8080
```

Ortam değişkeni ya da gizli anahtar gerekmez. AI özelliklerini denemek için uygulamanın **AI** ayarlarından ücretsiz bir anahtar bağla.

## Pull request açmadan önce

Şu komutların hatasız çalıştığından emin ol. CI da aynı denetimleri yapar.

```bash
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm test
npm run build
```

## İlkeler

- **Sunucusuz kalmalı.** GDDForge statik bir site olarak kalmalı: sunucu yok, analitik yok, izleme yok.
- **AI isteğe bağlı kalmalı.** Sihirbaz ve dışa aktarma AI bağlantısı olmadan da çalışmalı; AI özellikleri bağlantı yokken sorun çıkarmadan devre dışı kalmalı. Geçiş ve bekleme kurallarının işlemesi için AI çağrılarını `src/lib/ai/client.ts` (`requestCompletion` ya da `completeJson`) üzerinden yap ve `AiError` durumunda bir yedek yol sun.
- **Model çıktısına güvenme.** Çıktıyı metin olarak göster, asla HTML olarak değil. Yapılandırılmış çıktıyı uzunluk sınırıyla yalnızca bilinen alanlara indir (`src/lib/chatMode.ts` içindeki `sanitizeUpdates`'e bak).
- **İki dil.** Kullanıcıya görünen her metnin Türkçesi ve İngilizcesi olmalı (`src/lib/i18n.ts`).
- **Yeni bir AI sağlayıcısı mı ekliyorsun?** `src/lib/ai/providers.ts` içine bir ön ayar ekle, uç noktanın tarayıcıdan gelen CORS isteklerini kabul ettiğini dene ve kökenini `src/lib/ai/csp.ts` dosyasına ekle (derlemenin `connect-src` listesi buradan gelir).
- **Gizli bilgileri asla commit'leme.** API anahtarları tarayıcıdaki AI ayarlarında durur; asla kodda, testlerde ya da ekran görüntülerinde olmamalı.
- **Pull request'leri küçük** ve odaklı tut, açıklamasını net yaz. Mantık değişikliklerine test, arayüz değişikliklerine ekran görüntüsü ekle.

Kodun nasıl bir araya geldiği [docs/architecture.tr.md](docs/architecture.tr.md) belgesinde anlatılıyor.

## Hata ve fikir bildirme

Issue şablonlarını kullan. Güvenlik sorunları için herkese açık issue açmak yerine [SECURITY.md](SECURITY.md) dosyasındaki adımları izle.

Katkı vererek katkının [MIT lisansı](LICENSE) ile lisanslanmasını kabul etmiş olursun.
