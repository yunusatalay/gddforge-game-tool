# GDDForge

[English](README.md) · **Türkçe**

[![CI](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml) [![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)
[![Canlı demo](https://img.shields.io/badge/demo-gddforge.yunusatalay.com-f5a524)](https://gddforge.yunusatalay.com/)

GDDForge, **Oyun Tasarım Belgesi (GDD)** hazırlamana yardım eder. Belgeni 9 adımlı bir sihirbazla doldurabilirsin. İstersen AI sana sorular sorar ve sohbet ettikçe belgeyi doldurur. Bitirdiğinde **PDF, DOCX, Markdown ya da JSON** olarak indirirsin. Arayüz Türkçe ve İngilizcedir.

**Hemen dene:** [gddforge.yunusatalay.com](https://gddforge.yunusatalay.com/)

https://github.com/user-attachments/assets/fd01598b-f235-42a7-9af6-17bd0162e6f1

- **Sunucu ve hesap yok.** GDDForge tamamen tarayıcında çalışan statik bir web sitesidir. Taslağın yalnızca senin tarayıcına kaydedilir.
- **AI isteğe bağlı.** Sihirbaz ve tüm dışa aktarmalar AI olmadan da çalışır. AI yardımı (sohbet modu, taslak yazdırma, benzer oyunlar) istersen Google Gemini, OpenRouter ya da Groq'tan ücretsiz bir anahtar bağlayabilir veya Ollama ile kendi bilgisayarında bir model çalıştırabilirsin.
- **Otomatik geçiş.** Birden fazla sağlayıcı bağlayabilirsin. Biri sınırına ulaştığında sıradaki devreye girer.
- **Açık kaynak.** [MIT lisansıyla](LICENSE) yayınlanır.

![Kısa bir tur: sihirbazı başlat, oyuna ad ver ve türünü seç, vizyonu yazıp bir öneri ekle, sonra inceleme adımında PDF'yi indir](docs/images/tour-tr.gif)

## İçindekiler

- [Özellikler](#özellikler)
- [Başlarken](#başlarken)
- [AI bağlama](#ai-bağlama)
- [Gizlilik](#gizlilik)
- [Yerelde çalıştırma](#yerelde-çalıştırma)
- [Kendi kopyanı yayınla](#kendi-kopyanı-yayınla)
- [Nasıl çalışır?](#nasıl-çalışır)
- [Yol haritası](#yol-haritası)
- [Katkı ve güvenlik](#katkı-ve-güvenlik)
- [Lisans](#lisans)

## Özellikler

| | |
|---|---|
| **9 adımlı sihirbaz** | Oyun bilgisi, vizyon, mekanikler, hikâye, karakterler, sahneler, arayüz, hedefler ve teknik bilgiler (motor, platform, hedef kitle) ve son inceleme. Vizyon, mekanik, hikâye, arayüz ve hedef adımlarında, yazdıklarına göre sıralanan Türkçe hazır öneriler var; tıkladığın öneri metnine eklenir, "Başka öner" yenilerini getirir. Yalnızca ad ve tür zorunlu (Diğer'i seçip kendi türünü yazabilirsin); boş bir adımı tek tıkla atlayabilirsin. İmleç her adımda alana gelir, Ctrl+Enter ile ilerlersin; karakter ve sahne listelerinde Enter yeni satır açar, birden çok satır yapıştırınca her biri ayrı satır olur. "Otomatik kaydedildi" işareti taslağın bu tarayıcıda tutulduğunu gösterir. |
| **Sohbet modu** | Fikrini kendi cümlelerinle anlat. AI sorular sorar ve konuştukça belgeyi doldurur. Bir değişikliği beğenmedin mi? **Son AI değişikliğini geri al** belgeyi eski hâline döndürür. Sohbet kaydedilir; sayfayı yenilesen de kaybolmaz. |
| **AI ile yazım** | Uzun metin alanlarının herhangi biri için taslak yazdır ya da metnini geliştirt. Taslak, sen onaylamadan uygulanmaz. |
| **Benzer oyunlar** | İlham almak ve oyununu konumlandırmak için benzer fikirdeki oyunları gör. |
| **Dışa ve içe aktarma** | Kapak sayfası, tıklanabilir içindekiler ve sayfa numaralarıyla paylaşmaya hazır bir PDF ya da DOCX, GitHub, Notion ya da Obsidian için Markdown indir. Taslağı JSON olarak kaydet, sonra istediğin cihazda yeniden aç. Başlangıç sayfasından hazır bir örnek belgeye de göz atabilirsin. |
| **İki dil** | Türkçe ve İngilizce arayüz ve belge çıktısı. |

![Canlı belge önizlemesiyle sihirbaz](docs/images/wizard-tr.png)

![Dışa aktarma seçenekleri: PDF, DOCX, Markdown ve JSON](docs/images/export-tr.png)

![Dışa aktarılan PDF: kapak ve iki içerik sayfası](docs/images/pdf-export-tr.png)

## Başlarken

1. Uygulamayı aç; sihirbazla ilerlemek için **Adım adım**'ı, AI ile konuşarak ilerlemek için **Sohbet ederek**'i seç.
2. İlerlemen tarayıcına otomatik olarak kaydedilir. **GDDForge** logosuna tıklayınca istediğin an ana menüye dönersin; taslağın silinmez, **Devam et** kaldığın yerden açar.
3. Son adımda belgeni indir.

Kayıt olman gerekmez. AI özelliklerini kullanmak için önce bir sağlayıcı bağla (aşağıda).

## AI bağlama

En kısa yol: ana menüde **Sohbet ederek**'i seç. Henüz bağlı bir AI yoksa GDDForge hemen sorar: Google AI Studio'nun anahtar sayfasını aç, ücretsiz bir anahtar oluştur, yapıştır ve **Bağla ve başla**'ya bas. Anahtar kaydedilmeden önce denenir.

![Sohbet başlarken hızlı AI kurulumu](docs/images/quick-connect-tr.png)

Sağ üstteki **AI bağla** düğmesine (bir sağlayıcı bağlıyken onun adını gösterir) tıklayıp anahtarı orada da yapıştırabilirsin. GDDForge, Gemini (`AQ.…`, eski anahtarlarda `AIza…`), Groq (`gsk_…`) ve OpenRouter (`sk-or-…`) anahtarlarını tanır ve yapıştırır yapıştırmaz dener. Yerel model için anahtar alanının altındaki **Ollama'yı ekle** düğmesini kullan. Sıralı birden fazla sağlayıcı, farklı bir model ya da **Yalnızca bu bilgisayarda çalışan AI'yı kullan** için aynı penceredeki **Gelişmiş** bölümünü aç.

![AI ayarları: anahtar alınacak yerler, anahtar alanı ve Ollama](docs/images/ai-settings-tr.png)

| Sağlayıcı | Ücret | Anahtarı nereden alırım? |
|---|---|---|
| Google Gemini | Ücretsiz katmanı var | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| OpenRouter | Ücretsiz modeller var, günlük sınırlı; varsayılan ayar birini kendisi seçer | [openrouter.ai/keys](https://openrouter.ai/keys) |
| Groq | Ücretsiz katmanı var | [console.groq.com/keys](https://console.groq.com/keys) |
| Ollama | Ücretsiz, kendi bilgisayarında çalışır | Anahtar gerekmez |
| Özel | OpenAI uyumlu herhangi bir uç nokta | Uç noktaya göre değişir |

Sağlayıcılar **senin belirlediğin sırayla** denenir. Biri sınıra takılırsa, kotası biterse, anahtarı reddedilirse ya da yanıt vermezse bir süre beklemeye alınır ve sıradaki kullanılır. Hiçbiri çalışmazsa sihirbaz yerleşik önerilerine döner, yani yazmaya devam edebilirsin; sohbet modu ise çalışan bir sağlayıcı ister.

```mermaid
flowchart LR
    A[AI isteği] --> B{Sıradaki<br/>sağlayıcı}
    B -->|beklemede| B
    B --> C[İsteği gönder]
    C -->|yanıt| D[Sonucu göster]
    C -->|"sınır, kota, geçersiz anahtar,<br/>yanıt yok"| E[Bu sağlayıcıyı beklet]
    E --> B
    B -->|kalmadı| F[Yerleşik öneriler]
```

### Ollama ile tamamen yerel kullanım

[Ollama](https://ollama.com)'yı kur ve bir model indir:

```bash
ollama pull llama3.2
```

GDDForge'u yerelde çalıştırıyorsan (`npm run dev`) hemen çalışır. Yayındaki bir GDDForge kopyasından bağlanacaksan Ollama'nın o sitenin adresinden gelen isteklere izin vermesi gerekir. Ollama zaten çalışıyorsa önce sistem tepsisindeki ya da menü çubuğundaki simgesinden kapat; yoksa ayar işe yaramaz. Resmî kopya için:

```powershell
# Windows (PowerShell)
$env:OLLAMA_ORIGINS = "https://gddforge.yunusatalay.com"; ollama serve
```

```bash
# macOS / Linux
OLLAMA_ORIGINS="https://gddforge.yunusatalay.com" ollama serve
```

Ollama Linux'ta servis olarak çalışıyorsa bunun yerine `sudo systemctl edit ollama.service` çalıştır, `[Service]` ve `Environment="OLLAMA_ORIGINS=https://gddforge.yunusatalay.com"` satırlarını ekle, sonra `sudo systemctl restart ollama` çalıştır.

Başka bir yerde yayınlanan bir kopya için onun adresini yaz. `https://<kullanıcı>.github.io` ya da `https://<grup>.gitlab.io` üzerindeki bir kopyada o hesabın ya da grubun tüm Pages siteleri bu adresi paylaşır; bu yüzden izni yalnızca GDDForge'u kullanırken aç ya da GDDForge'u yerelde çalıştır.

Yayındaki bir kopya Ollama'ya ilk kez bağlandığında Chrome ve Edge, sitenin bu cihazdaki diğer uygulama ve hizmetlere (eski sürümlerde yerel ağındaki cihazlara) erişip erişemeyeceğini sorar. **İzin ver**'i seç; engellersen GDDForge, site ayarlarından yeniden izin verene kadar Ollama'ya ulaşamaz.

## Gizlilik

- **GDDForge sunucusu yoktur.** Yazdığın hiçbir şey bize gönderilmez.
- Taslağın, sohbet geçmişin, ayarların ve API anahtarların **yalnızca tarayıcında** (localStorage) saklanır. Tarayıcı verilerini silersen bunlar da silinir.
- AI istekleri **tarayıcından doğrudan seçtiğin sağlayıcıya** gider. Anahtarın yalnızca o sağlayıcıya gönderilir.
- Ücretsiz katmanlarda sağlayıcı, kendi koşullarına göre gönderdiğin metni hizmetini geliştirmek için kullanabilir. Gizli projeler için Ollama'yı kullan ve AI ayarlarında **Yalnızca bu bilgisayarda çalışan AI'yı kullan** seçeneğini aç. Aksi hâlde Ollama kapalıysa otomatik geçiş metnini listendeki sıradaki sağlayıcıya gönderir.
- API anahtarın, diğer ayarlar gibi tarayıcında düz metin olarak durur. Ortak ya da herkese açık bir bilgisayarda anahtar bağlamaktan kaçın ve harcama sınırı olan anahtarlar kullan.

Uygulamadaki **Verilerin ve gizlilik** penceresi tam olarak neyin saklandığını listeler.

## Yerelde çalıştırma

[Node.js](https://nodejs.org) 24.15 ya da daha yeni bir sürüm gerekir.

```bash
npm install
npm run dev        # http://localhost:8080
```

Diğer komutlar:

```bash
npm test           # birim testleri
npm run lint       # ESLint
npm run build      # üretim derlemesi, dist/ klasörüne
npm run preview    # üretim derlemesini yerelde sun
```

Ortam değişkeni ya da gizli anahtar gerekmez.

## Kendi kopyanı yayınla

Resmî kopya Cloudflare Pages'te, `https://gddforge.yunusatalay.com` adresinde çalışır ve doğrudan bu repodan derlenir.

### Cloudflare Pages

1. Bu repoyu fork'la.
2. Cloudflare panelinde **Workers & Pages → Create application** yolunu izle, alttaki Pages bölümünde **Get started** düğmesine bas, **Import an existing Git repository** ile fork'unu seç.
3. Derleme ayarları:
   - Build komutu: `npm run build`
   - Çıktı klasörü: `dist`
   - Ortam değişkeni: `NODE_VERSION` = `24` (derleme Node 24.15 ya da daha yenisini ister)
4. Kaydet ve yayınla. Üretim dalına yapılan her push yeniden yayınlanır.
5. İsteğe bağlı: **Custom domains** altında `gddforge.example.com` gibi bir alt alan adı ekle. Alan adı Cloudflare'deyse DNS kaydını Cloudflare kendisi oluşturur; değilse gösterdiği CNAME kaydını DNS sağlayıcında ekle.

Derleme, sitenin yanına bir `_headers` dosyası yazar. Cloudflare Pages bu dosyayı okur ve Content-Security-Policy'yi gerçek bir başlık olarak gönderir; `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` başlıkları ve `assets/` içindeki adı hash'li dosyalar için uzun önbellek de buradan gelir. Bilinmeyen adresler `404.html` ile karşılanır; bu dosya uygulamanın kendisidir ve "bulunamadı" sayfasını gösterir.

`index.html`, `robots.txt`, `sitemap.xml` ve dışa aktarılan belgeler resmî adrese, `https://gddforge.yunusatalay.com` adresine yönlendirir. Kendi adresin için [`src/lib/site.ts`](src/lib/site.ts) içindeki `SITE_URL` değerini değiştir (fork'un kendisine bağlansın istiyorsan `GITHUB_URL`'i de).

### Diğer statik barındırma hizmetleri

`dist/` düz bir statik sitedir, bu yüzden https kullanan herhangi bir statik barındırma hizmetinde çalışır; düz http üzerinde uygulama yalnızca `localhost`'ta açılır (Netlify de `_headers` dosyasını okur; diğerlerinde yalnızca meta etiketindeki CSP geçerli olur). Site bir alt klasörden sunuluyorsa, GitHub Pages'in proje sitelerinde olduğu gibi (`https://<kullanıcı>.github.io/<repo>/`), derlemeyi bu yolu `BASE_PATH` değişkenine vererek yap; örneğin `BASE_PATH=/<repo>/ npm run build`. Windows'ta PowerShell kullan: `$env:BASE_PATH = "/<repo>/"; npm run build` (Git Bash yolu değiştirir).

### Neden ayrı bir (alt) alan adı?

GDDForge taslakları, ayarları ve API anahtarlarını localStorage'da tutar; tarayıcılar localStorage'ı kökene (origin) göre ayırır ve aynı kökendeki her sayfa onu okuyabilir. `https://<kullanıcı>.github.io` (GitHub Pages) ya da `https://<grup>.gitlab.io` (GitLab Pages) gibi paylaşılan bir adreste o hesabın ya da grubun tüm Pages siteleri tek bir kökendir; herhangi biri insanların GDDForge'a kaydettiği anahtarları okuyabilir. Yalnızca GDDForge için kullanılan bir alan adı ya da alt alan adı bunları ayrı tutar. (GDDForge bir `github.io` ya da `gitlab.io` adresinde her ziyarette uyarı gösterir ve bu uyarıyı AI ayarlarında da tutar.)

### İçerik Güvenlik Politikası (CSP)

Üretim derlemesi bir Content-Security-Policy ekler. Bu politika, sayfanın yalnızca kendisine, yerleşik AI sağlayıcılarına ve `localhost` üzerindeki Ollama'ya bağlanmasına izin verir. Bu yüzden yayındaki bir kopyada **özel** uç noktalar engellenir. Özel bir uç nokta kullanmak istersen GDDForge'u kendin barındır ve o adresin kökenini [`src/lib/ai/csp.ts`](src/lib/ai/csp.ts) dosyasına ekle. Derleme `connect-src` listesini bu dosyadan okur; AI ayarları da listede olmayan bir adres için uyarır.

## Nasıl çalışır?

```mermaid
flowchart TB
    subgraph Browser["Tarayıcın"]
        UI["GDDForge (statik site)"]
        LS[("localStorage:<br/>taslak, ayarlar, anahtarlar")]
        UI <--> LS
    end
    UI -->|"HTTPS, senin anahtarın"| G[Google Gemini]
    UI -->|"HTTPS, senin anahtarın"| O[OpenRouter]
    UI -->|"HTTPS, senin anahtarın"| Q[Groq]
    UI -->|"HTTP, localhost"| L[Bilgisayarındaki Ollama]
    Host["Statik barındırma<br/>(Cloudflare Pages, Netlify...)"] -.->|"yalnızca dosyaları sunar"| UI
```

Barındırma hizmeti yalnızca dosyaları sunar. Tüm iş tarayıcında yapılır.

Kodun ayrıntıları için [docs/architecture.tr.md](docs/architecture.tr.md) belgesine bak.

```
src/
├── lib/ai/          Kendi anahtarınla AI: sağlayıcı ön ayarları, ayarlar, istek yönlendirici
├── lib/             GDD tipleri, taslak kaydı, öneriler, PDF/DOCX/Markdown çıktısı, çeviriler
├── components/      Sohbet modu, AI ayarları, önizleme, ortak arayüz
├── components/wizard/  Sihirbaz adımları, gezinme, doğrulama
├── hooks/           Taslak ve AI ayarları durumu
└── pages/           Ana sayfa ve 404
```

## Yol haritası

Sırada olabilecek fikirler. Öneri ve pull request'ler memnuniyetle karşılanır. Her sürümde nelerin değiştiği [CHANGELOG.tr.md](CHANGELOG.tr.md) dosyasında.

- [ ] Daha zengin belge: sahne açıklamaları, tasarım ilkeleri, temel oyun döngüsü, kapsam ve kilometre taşları
- [ ] Tek taslak yerine yan yana birden fazla proje

## Katkı ve güvenlik

- Katkılar memnuniyetle karşılanır. Ayrıntılar [CONTRIBUTING.tr.md](.github/CONTRIBUTING.tr.md) dosyasında.
- Güvenlik açıklarını lütfen [SECURITY.tr.md](.github/SECURITY.tr.md) dosyasında anlatıldığı gibi gizli olarak bildir.
- Katılan herkes [davranış kurallarına](.github/CODE_OF_CONDUCT.tr.md) uyar.

## Lisans

GDDForge, [MIT lisansı](LICENSE) ile yayınlanmıştır.

PDF çıktısında kullanılan Noto Sans yazı tipi (`public/fonts/`) [SIL Open Font License 1.1](public/fonts/OFL.txt) ile lisanslanmıştır. Arayüz yazı tipleri Figtree ve Instrument Sans, [Fontsource](https://fontsource.org) üzerinden uygulamayla birlikte gelir ve onlar da SIL Open Font License 1.1 ile lisanslanmıştır. Her derleme, siteye giren bütün paketlerin lisanslarını [`licenses.txt`](https://gddforge.yunusatalay.com/licenses.txt) dosyasına yazar.
