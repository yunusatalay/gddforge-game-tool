# GDDForge

[English](README.md) · **Türkçe**

[![CI](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/yunusatalay/gddforge-game-tool/actions/workflows/ci.yml) [![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)
[![Canlı demo](https://img.shields.io/badge/demo-gddforge.yunusatalay.com-f5a524)](https://gddforge.yunusatalay.com/)

GDDForge, **Oyun Tasarım Belgesi (GDD)** hazırlamana yardım eder. Belgeni 9 adımlı bir sihirbazla doldurabilirsin. İstersen AI sana sorular sorar ve sohbet ettikçe belgeyi doldurur. Bitirdiğinde **PDF, DOCX, Markdown ya da JSON** olarak indirirsin. Arayüz Türkçe ve İngilizcedir.

**Hemen dene:** [gddforge.yunusatalay.com](https://gddforge.yunusatalay.com/)

- **Sunucu ve hesap yok.** GDDForge tamamen tarayıcında çalışan statik bir web sitesidir. Taslağın yalnızca senin tarayıcına kaydedilir.
- **AI isteğe bağlı.** Her şey AI olmadan da çalışır. Yardım istersen Google Gemini, OpenRouter ya da Groq'tan ücretsiz bir anahtar bağlayabilir veya Ollama ile kendi bilgisayarında bir model çalıştırabilirsin.
- **Otomatik geçiş.** Birden fazla sağlayıcı bağlayabilirsin. Biri sınırına ulaştığında sıradaki devreye girer.
- **Açık kaynak.** [MIT lisansıyla](LICENSE) yayınlanır.

![Kısa bir tur: sihirbazı başlat, oyuna ad ver ve türünü seç, vizyonu yazıp bir öneri ekle, sonra inceleme adımında PDF'i indir](docs/images/tour-tr.gif)

## İçindekiler

- [Özellikler](#özellikler)
- [Başlarken](#başlarken)
- [AI bağlama](#ai-bağlama)
- [Gizlilik](#gizlilik)
- [Yerelde çalıştırma](#yerelde-çalıştırma)
- [Yayınlama](#yayınlama)
- [Nasıl çalışır?](#nasıl-çalışır)
- [Yol haritası](#yol-haritası)
- [Katkı ve güvenlik](#katkı-ve-güvenlik)
- [Lisans](#lisans)

## Özellikler

| | |
|---|---|
| **9 adımlı sihirbaz** | Oyun bilgisi, vizyon, mekanikler, hikâye, karakterler, sahneler, arayüz, hedefler ve son inceleme. Her adımda, yazdıklarına göre sıralanan Türkçe hazır öneriler var; tıkladığın öneri metnine eklenir, "Başka öner" yenilerini getirir. Yalnızca ad ve tür zorunlu (Diğer'i seçip kendi türünü yazabilirsin); boş bir adımı tek tıkla atlayabilirsin. İmleç her adımda alana gelir, Ctrl+Enter ile ilerlersin; karakter ve sahne listelerinde Enter yeni satır açar, birden çok satır yapıştırınca her biri ayrı satır olur. "Otomatik kaydedildi" işareti taslağın bu tarayıcıda tutulduğunu gösterir. |
| **Sohbet modu** | Fikrini kendi cümlelerinle anlat. AI sorular sorar ve konuştukça belgeyi doldurur. Bir değişikliği beğenmedin mi? **Son AI değişikliğini geri al** belgeyi eski hâline döndürür. Sohbet kaydedilir; sayfayı yenilesen de kaybolmaz. |
| **AI ile yazım** | Herhangi bir metin alanı için taslak yazdır ya da metnini geliştirt. Taslak, sen onaylamadan uygulanmaz. |
| **Benzer oyunlar** | İlham almak ve oyununu konumlandırmak için benzer fikirdeki oyunları gör. |
| **Dışa ve içe aktarma** | Kapak sayfası, tıklanabilir içindekiler ve sayfa numaralarıyla paylaşmaya hazır bir PDF ya da DOCX, GitHub, Notion ya da Obsidian için Markdown indir. Taslağı JSON olarak kaydet, sonra istediğin cihazda yeniden aç. Başlangıç sayfasından hazır bir örnek belgeye de göz atabilirsin. |
| **İki dil** | Türkçe ve İngilizce arayüz ve belge çıktısı. |

![Canlı belge önizlemesiyle sihirbaz](docs/images/wizard-tr.png)

![Dışa aktarma seçenekleri: PDF, DOCX, Markdown ve JSON](docs/images/export-tr.png)

![Dışa aktarılan PDF: kapak, içindekiler ve ilk sayfalar](docs/images/pdf-export-tr.png)

## Başlarken

1. Uygulamayı aç; adım adım ilerlemek için **Sihirbaz**'ı, AI ile konuşarak ilerlemek için **Sohbet**'i seç.
2. İlerlemen tarayıcına otomatik olarak kaydedilir. **GDDForge** logosuna tıklayınca istediğin an ana menüye dönersin; taslağın silinmez, **Devam et** kaldığın yerden açar.
3. Son adımda belgeni indir.

Kayıt olman gerekmez. AI özelliklerini kullanmak için önce bir sağlayıcı bağla (aşağıda).

## AI bağlama

En kısa yol: ana menüde **Sohbet**'i seç. Henüz bağlı bir AI yoksa GDDForge hemen sorar: Google AI Studio'nun anahtar sayfasını aç, ücretsiz bir anahtar oluştur, yapıştır ve **Bağla ve başla**'ya bas. Anahtar kaydedilmeden önce denenir.

![Sohbet başlarken hızlı AI kurulumu](docs/images/quick-connect-tr.png)

Sağ üstteki **AI bağla** (ya da **AI açık**) düğmesine tıklayıp anahtarı orada da yapıştırabilirsin. GDDForge, Gemini (`AIza…`), Groq (`gsk_…`) ve OpenRouter (`sk-or-…`) anahtarlarını tanır ve yapıştırır yapıştırmaz dener. Yerel model, sıralı birden fazla sağlayıcı, farklı bir model ya da **Yalnızca bu bilgisayarda çalışan AI'yı kullan** için aynı penceredeki **Gelişmiş** bölümünü aç.

![Sağlayıcı kartlarıyla AI ayarları](docs/images/ai-settings-tr.png)

| Sağlayıcı | Ücret | Anahtarı nereden alırım? |
|---|---|---|
| Google Gemini | Ücretsiz katmanı var | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| OpenRouter | Adı `:free` ile biten modeller ücretsiz, günlük sınırlı | [openrouter.ai/keys](https://openrouter.ai/keys) |
| Groq | Ücretsiz katmanı var | [console.groq.com/keys](https://console.groq.com/keys) |
| Ollama | Ücretsiz, kendi bilgisayarında çalışır | Anahtar gerekmez |
| Özel | OpenAI uyumlu herhangi bir uç nokta | Uç noktaya göre değişir |

Sağlayıcılar **senin belirlediğin sırayla** denenir. Biri sınıra takılırsa, kotası biterse, anahtarı reddedilirse ya da yanıt vermezse bir süre beklemeye alınır ve sıradaki kullanılır. Hiçbiri çalışmazsa GDDForge yerleşik önerilerini gösterir; yani yazmaya her zaman devam edebilirsin.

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

GDDForge'u yerelde çalıştırıyorsan (`npm run dev`) hemen çalışır. Yayındaki bir GDDForge kopyasından bağlanacaksan Ollama'nın o sitenin adresinden gelen isteklere izin vermesi gerekir. Resmî kopya için:

```powershell
# Windows (PowerShell)
$env:OLLAMA_ORIGINS = "https://gddforge.yunusatalay.com"; ollama serve
```

```bash
# macOS / Linux
OLLAMA_ORIGINS="https://gddforge.yunusatalay.com" ollama serve
```

Başka bir yerde yayınlanan bir kopya için onun adresini yaz. `https://<kullanıcı>.github.io` üzerindeki bir kopyada o hesabın tüm Pages siteleri bu adresi paylaşır; bu yüzden izni yalnızca GDDForge'u kullanırken aç ya da GDDForge'u yerelde çalıştır.

## Gizlilik

- **GDDForge sunucusu yoktur.** Yazdığın hiçbir şey bize gönderilmez.
- Taslağın, sohbet geçmişin, ayarların ve API anahtarların **yalnızca tarayıcında** (localStorage) saklanır. Tarayıcı verilerini silersen bunlar da silinir.
- AI istekleri **tarayıcından doğrudan seçtiğin sağlayıcıya** gider. Anahtarın yalnızca o sağlayıcıya gönderilir.
- Ücretsiz katmanlarda sağlayıcı, kendi koşullarına göre gönderdiğin metni hizmetini geliştirmek için kullanabilir. Gizli projeler için Ollama'yı kullan ve AI ayarlarında **Yalnızca bu bilgisayarda çalışan AI'yı kullan** seçeneğini aç. Aksi hâlde Ollama kapalıysa otomatik geçiş metnini listendeki sıradaki sağlayıcıya gönderir.
- API anahtarın, diğer ayarlar gibi tarayıcında düz metin olarak durur. Ortak ya da herkese açık bir bilgisayarda anahtar bağlamaktan kaçın ve harcama sınırı olan anahtarlar kullan.

Uygulamadaki **Verilerin ve gizlilik** penceresi tam olarak neyin saklandığını listeler.

## Yerelde çalıştırma

[Node.js](https://nodejs.org) 20 ya da daha yeni bir sürüm gerekir.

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

## Yayınlama

`dist/` klasörü düz bir statik sitedir ve herhangi bir statik barındırma hizmetinde çalışır.

### Kendi kopyanı GitHub Pages'te yayınla

1. Bu repoyu fork'la (ya da bir kopyasını kendi hesabına gönder).
2. Kendi reponda **Settings → Pages** sayfasını aç ve **Source** olarak **GitHub Actions**'ı seç.
3. **Actions → Deploy to GitHub Pages → Run workflow** ile yayını başlat.
4. Site `https://<kullanıcı>.github.io/<repo>/` adresinde yayına girer. İş akışı sitenin nereden sunulduğunu GitHub'a sorar; alt klasör kendiliğinden ayarlanır. (Gerekirse `BASE_PATH` adlı bir repo değişkeni bunu geçersiz kılar.)

Her push'ta otomatik yayın istersen [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) dosyasında `on:` altına `push: branches: [main]` ekle.

[`index.html`](index.html), arama motorlarını ve bağlantı önizlemelerini resmî adrese, `https://gddforge.yunusatalay.com/` adresine yönlendirir. `canonical`, `og:url`, `og:image` ve `twitter:image` etiketlerinde bu adresi kendi adresinle değiştir.

### Özel alan adı kullan (önerilir)

`https://<kullanıcı>.github.io` altındaki tüm siteler aynı kökeni (origin), dolayısıyla aynı tarayıcı deposunu paylaşır. Aynı hesaptaki başka bir GitHub Pages sitesi, insanların orada GDDForge'a kaydettiği API anahtarlarını ve taslakları okuyabilir. Özel bir alan adı GDDForge'a kendine ait bir köken verir; böylece başka hiçbir site bunları okuyamaz. Resmî kopyanın `gddforge.yunusatalay.com` adresinde çalışmasının nedeni budur. (GDDForge bir `github.io` adresinde çalışırken bir kez uyarı gösterir.)

1. Reponda **Settings → Pages** sayfasını aç, **Custom domain** alanına alan adını yaz (örneğin `gddforge.example.com`) ve **Save**'e bas. DNS kaydını oluşturmadan önce alan adını GitHub'a ekle; yoksa alt alan adını başkası sahiplenebilir.
2. DNS sağlayıcında bir **CNAME** kaydı ekle: ad `gddforge`, değer `<kullanıcı>.github.io` (repo adı olmadan).
3. DNS denetimi geçince **Enforce HTTPS** kutusunu işaretle. DNS değişiklikleri ve sertifika 24 saate kadar sürebilir.
4. Yayın iş akışını yeniden çalıştır. Site artık alan adının kökünden sunulur.

Ele geçirilmeye karşı ek koruma için alan adını hesabının **Settings → Pages** sayfasında doğrula. Repoya `CNAME` dosyası eklemen gerekmez: Pages GitHub Actions ile yayınlandığında GitHub bu dosyayı yok sayar ve ayarlarda girdiğin alan adını kullanır.

Netlify, Cloudflare Pages ya da yalnızca GDDForge için kullanılan bir GitHub organizasyonu da GDDForge'a kendine ait bir köken verir.

### Netlify, Cloudflare Pages, Vercel

- Build komutu: `npm run build`
- Çıktı klasörü: `dist`

Bu hizmetler siteyi alan adının kökünden sunduğu için `BASE_PATH` gerekmez.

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
    Host["Statik barındırma<br/>(GitHub Pages, Netlify...)"] -.->|"yalnızca dosyaları sunar"| UI
```

Barındırma hizmeti yalnızca dosyaları sunar. Tüm iş tarayıcında yapılır.

Kodun ayrıntıları için [docs/architecture.tr.md](docs/architecture.tr.md) belgesine bak.

```
src/
├── lib/ai/          Kendi anahtarınla AI: sağlayıcı ön ayarları, ayarlar, istek yönlendirici
├── lib/             GDD tipleri, taslak kaydı, öneriler, PDF/DOCX/Markdown çıktısı, çeviriler
├── components/      Sohbet modu, AI ayarları, önizleme, ortak arayüz
├── components/wizard/  Sihirbaz adımları, gezinme, doğrulama
└── pages/           Ana sayfa ve 404
```

## Yol haritası

Sırada olabilecek fikirler. Öneri ve pull request'ler memnuniyetle karşılanır.

- [ ] Daha zengin belge: sahne açıklamaları, tasarım ilkeleri, temel oyun döngüsü, kapsam ve kilometre taşları
- [ ] Tek taslak yerine yan yana birden fazla proje

## Katkı ve güvenlik

- Katkılar memnuniyetle karşılanır. Ayrıntılar [CONTRIBUTING.md](CONTRIBUTING.md) dosyasında.
- Güvenlik açıklarını lütfen [SECURITY.md](SECURITY.md) dosyasında anlatıldığı gibi gizli olarak bildir.

## Lisans

GDDForge, [MIT lisansı](LICENSE) ile yayınlanmıştır.

PDF çıktısında kullanılan Noto Sans yazı tipi (`public/fonts/`) [SIL Open Font License 1.1](public/fonts/OFL.txt) ile lisanslanmıştır. Arayüz yazı tipleri Figtree ve Instrument Sans, [Fontsource](https://fontsource.org) üzerinden uygulamayla birlikte gelir ve onlar da SIL Open Font License 1.1 ile lisanslanmıştır.
