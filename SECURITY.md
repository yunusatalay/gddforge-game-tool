# Security policy

**English** · [Türkçe](#güvenlik-politikası)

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
- Reading keys from the browser's own storage on the user's device (see the known limits in [docs/architecture.md](docs/architecture.md#known-limits))

---

# Güvenlik politikası

[English](#security-policy) · **Türkçe**

## Güvenlik açığı bildirme

Güvenlik sorunları için lütfen herkese açık bir issue **açma**. Bunun yerine gizli olarak bildir: reponun **Security** sekmesini aç ve **Report a vulnerability** seçeneğini kullan.

Ne bulduğunu, nasıl tekrarlanacağını ve bir saldırganın bununla ne yapabileceğini yaz. En kısa sürede yanıt alacaksın. Sorunu herkesle paylaşmadan önce düzeltmemiz için makul bir süre tanı.

Güvenlik düzeltmeleri yalnızca `main` dalındaki en son sürüme yapılır.

## GDDForge verilerini nasıl işler?

GDDForge, sunucu tarafı olmayan statik bir sitedir.

- GDD taslağı, uygulama tercihleri ve AI ayarları (API anahtarları dahil) yalnızca kullanıcının tarayıcısında saklanır.
- AI istekleri tarayıcıdan doğrudan kullanıcının ayarladığı sağlayıcıya gider. Bir anahtar yalnızca kendi sağlayıcısına, Bearer token olarak gönderilir.
- Model çıktısı güvenilmez kabul edilir. Metin olarak gösterilir (asla HTML olarak değil); yapılandırılmış çıktı, belgeye dokunmadan önce uzunluk sınırıyla yalnızca bilinen alanlara süzülür.
- İçe aktarılan JSON dosyaları boyutla sınırlanır ve aynı şekilde doğrulanır.
- Üretim derlemeleri, satır içi ve üçüncü taraf betikleri engelleyen ve ağ erişimini sayfanın kendisi, yerleşik AI sağlayıcıları ve localhost'taki Ollama ile sınırlayan bir Content-Security-Policy içerir. Cloudflare Pages'teki resmî kopya bunu ayrıca çerçeve içinde açılmayı yasaklayan bir HTTP başlığı olarak gönderir; yanında `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` ve `Cross-Origin-Opener-Policy` başlıkları da vardır.

## Kapsam

Kapsamda:

- XSS ya da belge içeriğinin, içe aktarılan bir JSON dosyasının veya model çıktısının betik çalıştırmasına yol açan her yol
- Saklanan bir API anahtarının kendi sağlayıcısı dışında birine sızması
- Content-Security-Policy'nin aşılması
- Derleme sürecindeki, üretilen `_headers` dosyasındaki ya da GitHub Actions iş akışlarındaki sorunlar

Yayın notu: Resmî kopya Cloudflare Pages'te, kendine ait bir alt alan adında (`https://gddforge.yunusatalay.com`) çalışır; kökenini ve localStorage'ını başka hiçbir siteyle paylaşmaz. `https://<kullanıcı>.github.io` ya da `https://<grup>.gitlab.io` gibi paylaşılan bir adreste yayınlanan bir fork için durum farklıdır: o hesabın ya da grubun tüm Pages siteleri aynı kökendir ve orada saklanan anahtarları ve taslakları okuyabilir. Uygulama `github.io` ya da `gitlab.io` adresinde her ziyarette uyarı gösterir ve uyarıyı AI ayarlarında da tutar; README de ayrı bir (alt) alan adı önerir.

Kapsam dışında:

- Bir AI sağlayıcısının, kullanıcının kendi isteğiyle gönderdiği veriyle ne yaptığı
- Zaten ele geçirilmiş bir tarayıcı ya da cihaz veya cihaza fiziksel erişim gerektiren saldırılar
- Kullanıcının kendi cihazında, tarayıcının deposundan anahtarların okunması (bkz. [docs/architecture.tr.md](docs/architecture.tr.md#bilinen-sınırlar) içindeki bilinen sınırlar)
