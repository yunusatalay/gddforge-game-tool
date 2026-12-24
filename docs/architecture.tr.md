# Mimari

[English](architecture.md) · **Türkçe**

Bu sayfa katkı verenler içindir. GDDForge'un nasıl kurulduğunu ve neden böyle kurulduğunu anlatır.

## Genel bakış

GDDForge, **Vite, React 19, TypeScript, Tailwind CSS 4 ve shadcn/ui** (Radix bileşenleri) ile yazılmış tek sayfalık bir uygulamadır. Sunucu tarafı yoktur: derleme çıktısı statik dosyalardan oluşur ve tüm mantık tarayıcıda çalışır.

```mermaid
flowchart TB
    subgraph UI["Arayüz (src/components, src/pages)"]
        Index[pages/Index.tsx]
        Wizard[components/wizard/*]
        ChatUI[ChatMode]
        Settings[AiSettingsDialog]
    end
    subgraph Tasks["AI görevleri (src/lib)"]
        Sugg[aiSuggestions.ts]
        Chat[aiChat.ts]
        ChatTask[chatMode.ts]
        Similar[similarGames.ts]
    end
    subgraph AI["AI katmanı (src/lib/ai)"]
        Client[client.ts<br/>yönlendirici, bekleme]
        Store[settings.ts]
        Presets[providers.ts]
    end
    Data[gddStorage.ts<br/>taslak, JSON içe/dışa aktarma]
    Docs[docGenerators.ts<br/>PDF, DOCX]
    Offline[suggestions.ts<br/>yerleşik listeler]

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

## Klasörler

| Yol | İçerik |
|---|---|
| `src/pages/` | `Index.tsx` (uygulama kabuğu: mod, adım, taslak durumu) ve `NotFound.tsx` |
| `src/components/wizard/` | Sihirbaz adımları, gezinme, doğrulama, JSON içe aktarma (ortak üst çubuk `src/components/AppBar.tsx`) |
| `src/components/` | Sohbet modu (`ChatMode`), AI ayarları, satır içi AI taslağı, benzer oyunlar, önizleme, gizlilik ve sürüm notları pencereleri |
| `src/components/ui/` | Gerçekten kullanılan shadcn/ui bileşenleri |
| `src/lib/ai/` | Sağlayıcı ön ayarları, AI ayarlarının saklanması, istek yönlendirici |
| `src/lib/` | GDD tipleri, taslak kaydı, AI görev modülleri, yerleşik öneriler, PDF/DOCX/Markdown çıktısı, çeviriler (`i18n.ts`) |
| `src/test/` | Vitest birim testleri |
| `public/fonts/` | PDF çıktısı için Noto Sans ve lisansı |

## Veri ve saklama

Her şey tarayıcıda saklanır. Anahtar adları `gddforge:` ile başlar.

| Depolama | Anahtar | İçerik |
|---|---|---|
| localStorage | `gddforge:draft:v1` | GDD taslağı |
| localStorage | `gddforge:mode` | Sihirbaz, Sohbet ya da başlangıç sayfası |
| localStorage | `gddforge:last-work-mode` | **Devam et**'in neyi açacağı |
| localStorage | `gddforge:doc-id` | Taslak kimliği: kayıtlı sohbeti taslağına bağlar, açık sekmelerin aynı taslakta kalmasını sağlar |
| localStorage | `gddforge:lang` | Arayüz dili |
| localStorage | `gddforge:theme` | Seçildiyse açık ya da koyu tema (seçilene kadar sistem ayarı belirler) |
| localStorage | `gddforge:preview-hidden` | Sihirbaz önizlemesinin gizli olup olmadığı |
| localStorage | `gddforge:ai:v1` | AI bağlantıları, **API anahtarları dahil**, ve "yalnızca yerel" anahtarı |
| localStorage | `gddforge:sugg:*` | AI öneri önbelleği (7 gün; "Baştan başla" ile silinir) |
| localStorage | `gddforge:chat:v1` | Sohbet geçmişi (son 60 mesaj; "Baştan başla" ve JSON içe aktarma ile silinir) |
| sessionStorage | `gddforge:ai:cooldown` | Hangi bağlantıların ne zamana kadar beklemede olduğu |

Depodan okunan ya da JSON'dan içe aktarılan her veri `sanitizeGdd` ile doğrulanır: bilinmeyen alanlar atılır, metinlerin uzunluğu sınırlanır, tekrarlanan kimlikler yenilenir. `parseGddJson` 1 MB'tan büyük dosyaları reddeder.

## AI katmanı

### Sağlayıcılar

`providers.ts`; Google Gemini, OpenRouter, Groq, Ollama ve özel uç nokta için ön ayarları içerir. Hepsi **OpenAI uyumlu** `/chat/completions` API'sini konuştuğu için tüm sağlayıcılar tek bir kod yolundan geçer. Her ön ayarın tarayıcıdan gelen CORS isteklerini kabul ettiği ve hata gövdelerini sayfaya açtığı denendi.

### Yönlendirici

`client.ts` içindeki `requestCompletion`, kullanılabilir bağlantıları kullanıcının belirlediği sırayla dener:

```mermaid
sequenceDiagram
    participant T as AI görevi
    participant R as Yönlendirici (client.ts)
    participant P1 as Sağlayıcı 1
    participant P2 as Sağlayıcı 2
    T->>R: requestCompletion(body)
    R->>R: beklemedeki bağlantıları atla
    R->>P1: POST /chat/completions
    P1-->>R: 429 (retryDelay 40 sn)
    R->>R: Sağlayıcı 1'i 40 sn beklet
    R->>P2: POST /chat/completions
    P2-->>R: 200 OK
    R-->>T: yanıt
```

| Hata | Bekleme süresi |
|---|---|
| Hız sınırı (429) | Sağlayıcı `retryDelay` verdiyse o süre, yoksa 1 dakika |
| Günlük kota bitti (kota mesajlı 429) | Sağlayıcı süre verdiyse o süre, yoksa 60 dakika |
| Ödeme gerekli (402) ya da bütçe aşıldı (bunu söyleyen 403) | 60 dakika |
| Anahtar reddedildi (401, mesaj denetimine takılma dışındaki 403 ya da Gemini'nin "API key not valid" içeren 400'ü) | 60 dakika |
| Model bulunamadı (404) | 60 dakika; bu bilgisayardaki bir model için 1 dakika |
| Hesabın gizlilik ayarları ücretsiz modellere izin vermiyor (OpenRouter'ın 404'ü) | 1 dakika |
| Sunucu hatası (5xx) | 30 saniye |
| Ağ hatası ya da zaman aşımı | 1 dakika |

Bekleme süreleri en fazla 60 dakikadır ve sessionStorage'da tutulur; sekme kapanınca sıfırlanır.

Diğer ayrıntılar:

- **Gevşetilmiş yeniden deneme.** İsteğe bağlı özellikler (`tool_choice`, `response_format`, `reasoning_effort`) kullanılan bir istek 400 dönerse yönlendirici `tool_choice`'ı `auto` yapıp `response_format` ve `reasoning_effort` olmadan bir kez daha dener. Hata, modelin araç çağıramadığını söylüyorsa `tools` da çıkarılır; istemler zaten düz JSON da ister.
- **`Retry-After` tarayıcıdan çoğu zaman okunamaz**, çünkü sağlayıcıların çoğu bu başlığı CORS ile açmaz. Yönlendirici okuyabildiğinde onu kullanır, okuyamazsa Gemini'nin JSON hata gövdesindeki `retryDelay` alanına bakar.
- **Geçici sorunlar.** Bütün bağlantılar sunucu hatası, zaman aşımı ya da ulaşılamama yüzünden beklemedeyse, kullanıcının yaptığı istek, sağlam olanlardan sonra onları da yeniden dener; arka plan istekleri denemez. Başka seçenek kalmadıysa reddedilen anahtar ya da bitmiş günlük kota da yeniden sorulur.
- **200 yanıtındaki hatalar.** OpenRouter, üretim sırasındaki hataları 200 yanıtının ya da akışın içinde bildirir. Tek parça gelen hatalı yanıt sıradaki sağlayıcıya geçirir; bozulan akış hatasını gösterir.
- **Ayarlar her zaman geçerlidir.** Yönlendirici her göndermeden önce bağlantının hâlâ `usableProviders()` içinde olduğunu denetler; "yalnızca yerel"i açmak süren bir geçişi de durdurur.
- **Sınırlar.** Her istek varsayılan olarak 60 saniyede, bu bilgisayardaki bir model için 5 dakikada zaman aşımına uğrar. Yanıtlar 200.000 karakterle, akışlar 60.000 karakter ya da 3 dakikayla sınırlıdır.
- **Günlüklerde anahtar olmaz.** Hata metni konsola yazılmadan önce maskelenir ve kısaltılır.
- Hiçbir bağlantı çalışmazsa yönlendirici bir `AiError` fırlatır. Türü sorunu adlandırır (`exhausted`, `rejected`, `too_long`, `server`, `timeout`, `unreachable`); `errorText.ts` bunu mesaja çevirir. Her görev bunu yakalar ve geri çekilir: öneriler `suggestions.ts`'ten gelir, arayüzde "AI bağla" düğmesi görünür.

### Görevler

| Modül | Ne yapar? | Çıktının işlenmesi |
|---|---|---|
| `aiSuggestions.ts` | Bir alan için öneri çipleri | Liste uzunluk ve sayıya göre süzülür, 7 gün önbelleğe alınır |
| `aiChat.ts` | Akışlı yazım yardımcısı | Taslak, kod bloğundan çıkarılır ve onaya sunulur |
| `chatMode.ts` | Sohbet turu: yanıt ve belge güncellemeleri | JSON ayrıştırılır, `sanitizeUpdates` yalnızca bilinen alanları uzunluk sınırıyla tutar |
| `similarGames.ts` | Benzer oyunlar | Liste süzülür ve sınırlanır |

Modelden gelen her çıktı **güvenilmez** kabul edilir: metin olarak gösterilir (asla HTML olarak değil) ve belgeye dokunmadan önce süzülür.

## Derleme ve yayınlama

- Resmî kopyayı Cloudflare Pages bu repodan derler ve sunar (`npm run build`, çıktı `dist`).
- `vite.config.ts`, Vite `base` değeri için `BASE_PATH` değişkenini okur (varsayılan `/`). Cloudflare Pages'te `/` kalır; `<kullanıcı>.github.io/<repo>/` gibi bir alt klasörden sunulan bir fork bunu derlerken ayarlar. Uygulama tek sayfasını "bulunamadı" sayfasından ayırmak için adresi `import.meta.env.BASE_URL` ile karşılaştırır; yazı tipleri de buna göre yüklenir.
- Yalnızca derlemede çalışan küçük bir eklenti **Content-Security-Policy** meta etiketini ekler, `dist/_headers` dosyasını yazar ve `index.html`'i `404.html` olarak kopyalar; statik barındırma hizmetleri bilinmeyen adreslerde bu dosyayı sunar. CSP tek bir yerde, `src/lib/securityHeaders.ts` içinde tanımlıdır. `_headers` onu `frame-ancestors 'none'` eklenmiş bir başlık olarak gönderir (meta etiketi bu yönergeyi taşıyamaz); yanında `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `assets/*` için bir yıllık değişmez önbellek ve sayfa için `no-cache, no-transform` de vardır (`no-transform`, Cloudflare'in kendi analiz betiğini eklemesini önler). `_headers` dosyasını okumayan hizmetlerde `src/main.tsx` yine başka bir sitenin çerçevesinde çalışmayı reddeder.
- `docGenerators.ts` (PDF ve DOCX) gerektiğinde yüklenir; ilk açılışı yavaşlatmaz.
- CI (`.github/workflows/ci.yml`), `main`'e her push'ta ve her pull request'te lint, tip denetimi, testler, derleme ve `npm audit` çalıştırır.
- Action'lar commit SHA'larına sabitlenmiştir ve iş akışı repoyu yalnızca okuyabilir.

## Bilinen sınırlar

- **API anahtarları localStorage'da düz metin olarak durur.** Sayfada çalışan herhangi bir betik bunları okuyabilir. Sıkı CSP (satır içi ya da üçüncü taraf betik yok) ve model çıktısının metin olarak gösterilmesi bu riski azaltır; yine de kullanıcılar harcama sınırı olan anahtarlar kullanmalı ve ortak bilgisayarlardan kaçınmalıdır.
- **GitHub ve GitLab Pages'te paylaşılan köken.** `https://<kullanıcı>.github.io` (ya da `https://<grup>.gitlab.io`) altındaki tüm siteler aynı kökendir ve localStorage'ı paylaşır. Orada yayınlanan bir fork, resmî kopyanın Cloudflare Pages'te kullandığı gibi kendine ait bir (alt) alan adına taşınmalıdır.
- **Otomatik geçiş ve gizlilik.** Otomatik geçiş aynı metni listedeki sıradaki sağlayıcıya gönderir. "Yalnızca yerel" anahtarı (`settings.ts` içindeki `localOnly`), `usableProviders`'ı localhost adresleriyle sınırlar; böylece metin hiçbir bulut sağlayıcısına ulaşmaz. Adı `cloud` ile biten Ollama modelleri Ollama'nın sunucularında çalıştığı için onlar da dışarıda kalır.
- **Özel uç noktalar ve CSP.** Yayındaki derleme yalnızca yerleşik sağlayıcılara ve localhost'taki Ollama'ya izin verir. Özel uç noktalar için kökeni `src/lib/ai/csp.ts` dosyasına eklenmiş, kendi barındırdığın bir derleme gerekir; `src/lib/securityHeaders.ts` bu listeden `connect-src` üretir.
- **Yayındaki kopyadan Ollama** kullanmak `OLLAMA_ORIGINS` gerektirir. GitHub Pages'te bu adres (`https://<kullanıcı>.github.io`), o kullanıcının tüm Pages siteleri tarafından paylaşılır.
- **Model adları değişir.** Ücretsiz model adları, özellikle OpenRouter'da, zaman zaman kaldırılır. OpenRouter'ın varsayılanı bu yüzden kendi ücretsiz yönlendiricisidir. Başka bir varsayılan kaldırılırsa `providers.ts` içinde `model`'i değiştir ve eski adı `retiredModels`'a ekle; kayıtlı ayarlar da yenisine geçer. Kullanıcılar ayarlarda "Modelleri getir" ile başka bir model seçebilir.
- **Sağlayıcıların desteklediği seçenekler farklıdır.** Gemini'nin OpenAI uyumlu uç noktası her seçeneği desteklemez. Gevşetilmiş yeniden deneme bunu bir ek istek pahasına çözer.

## Testler

```bash
npm test
```

Testler `src/test/` klasöründedir. Yönlendiriciyi (geçiş, bekleme, hata sınıflandırma, gevşetilmiş yeniden deneme, yanıt sınırları), AI görevlerinin ayrıştırma ve süzme işlemlerini, JSON içe/dışa aktarmayı ve taslak kaydını kapsar. Ağ çağrıları taklit edilir; testler hiçbir zaman gerçek bir sağlayıcıya bağlanmaz.
