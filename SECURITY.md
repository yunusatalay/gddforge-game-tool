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
- Production builds include a Content-Security-Policy that blocks inline and third-party scripts and limits network access to the page itself, the built-in AI providers and Ollama on localhost.

## Scope

In scope:

- XSS, or any way for document content, an imported JSON file or model output to run script
- Leaking a stored API key to anyone other than its provider
- Bypassing the Content-Security-Policy
- Problems in the build or the GitHub Actions workflows

Deployment note: on GitHub Pages, every site under `https://<user>.github.io` shares one origin and therefore one localStorage, so another Pages site of the same account could read the keys and drafts saved there. A public instance should run on its own origin, such as a custom domain, Netlify or Cloudflare Pages. The official copy runs on its own domain, `https://gddforge.yunusatalay.com`, for this reason, and the app shows a one-time warning when it runs on a `github.io` address. The README explains how to set up a custom domain.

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
- Üretim derlemeleri, satır içi ve üçüncü taraf betikleri engelleyen ve ağ erişimini sayfanın kendisi, yerleşik AI sağlayıcıları ve localhost'taki Ollama ile sınırlayan bir Content-Security-Policy içerir.

## Kapsam

Kapsamda:

- XSS ya da belge içeriğinin, içe aktarılan bir JSON dosyasının veya model çıktısının betik çalıştırmasına yol açan her yol
- Saklanan bir API anahtarının kendi sağlayıcısı dışında birine sızması
- Content-Security-Policy'nin aşılması
- Derleme sürecindeki ya da GitHub Actions iş akışlarındaki sorunlar

Yayın notu: GitHub Pages'te `https://<kullanıcı>.github.io` altındaki tüm siteler tek bir kökeni, dolayısıyla tek bir localStorage'ı paylaşır; aynı hesaptaki başka bir Pages sitesi orada saklanan anahtarları ve taslakları okuyabilir. Herkese açık bir kopya özel bir alan adı, Netlify ya da Cloudflare Pages gibi kendi kökeninde çalışmalıdır. Resmî kopya bu yüzden kendi alan adında, `https://gddforge.yunusatalay.com` adresinde çalışır; uygulama bir `github.io` adresinde çalışırken bir kez uyarı gösterir. Özel alan adının nasıl kurulacağı README'de anlatılır.

Kapsam dışında:

- Bir AI sağlayıcısının, kullanıcının kendi isteğiyle gönderdiği veriyle ne yaptığı
- Zaten ele geçirilmiş bir tarayıcı ya da cihaz veya cihaza fiziksel erişim gerektiren saldırılar
- Kullanıcının kendi cihazında, tarayıcının deposundan anahtarların okunması (bkz. [docs/architecture.tr.md](docs/architecture.tr.md#bilinen-sınırlar) içindeki bilinen sınırlar)
