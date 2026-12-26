# Değişiklik günlüğü

[English](CHANGELOG.md) · **Türkçe**

GDDForge'daki önemli değişiklikler. Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) kurallarına, sürüm numaraları [Anlamsal Sürümleme](https://semver.org/lang/tr/)'ye uyar:

- **MAJOR**: kayıtlı çalışmayı ya da uygulamanın kullanımını bozan değişiklikler. Örneğin eski kopyaların içe aktaramadığı bir JSON biçimi ya da kaldırılan bir özellik.
- **MINOR**: geri kalan her şeyi çalışır bırakan yeni özellikler.
- **PATCH**: düzeltmeler, metin ve belge değişiklikleri.

## [Yayınlanmadı]

## [2.1.6] - 2026-12-26

### Düzeltildi

- AI ayarları, sürüm notları ve gizlilik penceresi açılınca metnin iki yanında çizgi çıkmıyor.

### Değişti

- Bağımlılıklar güncellendi, TypeScript 6 ve arayüz yazı tipleri dahil.
- Paylaşım görseli ve README'deki tanıtım videosu güncel uygulamayı gösteriyor.

## [2.1.5] - 2026-12-24

### Düzeltildi

**Belgen**

- PDF: Word ya da Excel'den yapıştırılan listelerdeki gibi, sekmeden sonra gelen metin artık kaybolmuyor. Yazı tipinde olmayan işaretler yazıyla veriliyor (`→` yerine `->`), basılamayan karakterler bir bildirimde söyleniyor.
- Tarayıcı taslağı kaydedemezse JSON indirme düğmeli uyarı kaybolmuyor, ekranda kalıyor.
- Yapıştırırken ya da içe aktarırken sığmayan metinler ve satırlar bildiriliyor. "2. Bölüm" gibi, adın parçası olan numaralar korunuyor.
- Markdown çıktısı yalnızca bağlantıya benzeyen metni koruyor; listeleri, alıntıları ve düz satırları birbirine karıştırmıyor.
- Word'de Shift+Enter ile yapılan satır sonları artık iki kelimeyi birleştirmiyor.
- Önizleme, hedefler metni boşken de motoru, platformları ve hedef kitleyi gösteriyor.

**AI**

- Bir anahtar denenirken ya da istek sürerken "Yalnızca bu bilgisayarda çalışan AI'yı kullan" açılırsa hemen geçerli oluyor; silinen anahtarlar geri gelmiyor.
- Ollama'nın kendi bulutunda çalışan modelleri artık bu bilgisayarda çalışıyor sayılmıyor.
- Her sorunun kendi mesajı var: kullanım sınırı, reddedilen anahtar, olmayan model, fazla uzun metin, sağlayıcı hatası, zamanında gelmeyen cevap, yarıda kalan cevap.
- Sığmayan AI taslakları kesilmiyor; metnini taslakla değiştirdiğinde geri alabiliyorsun.
- "Tekrar dene", süren bir hız sınırı yoksa isteği gerçekten yeniden gönderiyor. Bu bilgisayardaki modellerin cevabı beş dakikaya kadar bekleniyor.
- Sohbette her cevaptan sonra imleç geri geliyor, cevapsız kalan mesaj kutuya dönüyor ve boştaki ikinci bir sekme konuşmanın üzerine yazmıyor.
- Boş satırlarla dolu bir cevap artık sayfayı donduramıyor.

**Arayüz**

- Pencereler kısa telefon ekranlarında kaydırılabiliyor; ikisi orada kapatılamıyordu.
- AI anahtarı alanının açık temada görünür bir kenarlığı var.
- Bir pencere, menü ya da AI yardımcısı kapanınca klavye odağı eski yerine dönüyor; AI cevapları ekran okuyucuya duyuruluyor.
- Üst çubuk ve indirme menüsü en dar telefonlara sığıyor; 1. adım neyin eksik olduğunu söylüyor.

### Değişti

- Derlemeler, siteye giren paketlerin lisanslarını içeren `licenses.txt` dosyasını barındırıyor.
- README, çalışan bir Ollama'nın nasıl yeniden başlatılacağını ve yayındaki bir kopyanın https gerektirdiğini anlatıyor.

## [2.1.4] - 2026-12-24

### Düzeltildi

- Ücretsiz AI anahtarı bağlamak yeniden çalışıyor. Google'ın yeni anahtarları (`AQ.…`) tanınıyor; Groq ve OpenRouter, eskileri kapatıldığı için güncel varsayılan modelleri kullanıyor. Kayıtlı ayarlar yeni modellere kendiliğinden geçiyor.
- Reddedilen bir anahtar ya da kaldırılmış bir model artık "sınıra takıldı" diye gösterilmiyor; varsayılan model yoksa suç anahtara atılmıyor.
- AI yardımcısı alanda yazılı olanı artık görüyor; "bunu kısalt" demek işe yarıyor.
- Sohbette hızlı bir cevabı durdurmak yazdığın metni silmiyor; "Tekrar dene" de hızlı cevabı yeniden gönderiyor.
- AI önerileri ve benzer oyunlar, bazı Ollama modelleri gibi araç çağıramayan modellerle de çalışıyor.
- "Yalnızca bu bilgisayarda çalışan AI'yı kullan" açıkken bulut anahtarı bağlanırsa anahtarın kullanılmadığı söyleniyor.
- Ekran okuyucular düğmeleri üzerlerinde yazan sözlerle okuyor; telefonda sihirbazın sayfa başlığı var.

### Değişti

- Sayfa `no-transform` ile gönderiliyor; Cloudflare artık kendi analiz betiğini eklemiyor. Güvenlik politikası betiğin çalışmasını zaten engelliyordu.
- Bağımlılıklar güncellendi, Motion 15 dahil.

## [2.1.3] - 2026-12-06

### Değişti

- Dışa aktarılan belgeler, seçilen türün örnek oyunlarını artık "Benzer oyunlar" başlığıyla listelemiyor. Sihirbaz bunları "Bu türden örnekler" adıyla, yalnızca ipucu olarak göstermeye devam ediyor.
- Son bölümün İngilizce adı, Türkçesiyle aynı şekilde çoğul: "Technical Specifications".
- Gizlilik penceresi, barındırma hizmetinin kopyanın çalıştığı yere bağlı olduğunu söylüyor; gddforge.yunusatalay.com için Cloudflare Pages adını veriyor.
- `Strict-Transport-Security` başlığına `includeSubDomains` eklendi.
- README ekran görüntüleri ve tanıtım animasyonu güncel arayüzle yenilendi.

### Eklendi

- İngilizce ve Türkçe davranış kuralları.

## [2.1.2] - 2026-12-06

### Düzeltildi

- Dolu bir alana yazınca metnin sonundan karakter silinmiyor; alan yalnızca daha fazlasını kabul etmiyor.
- Sohbet modunda listede boş bir satır varken gelen cevap artık bir karakteri ya da sahneyi ikilemiyor.
- Sohbetteki hızlı cevaplar (atla, açıkla, bitir) yazmakta olduğun metni artık silmiyor.
- Japonca, Çince ya da Korece giriş yönteminde bir kelimeyi onaylamak için Enter'a basmak artık sohbet mesajını göndermiyor.
- Güncellemeden önce açılmış bir sekmede PDF ya da Word indirilemezse artık genel bir hata yerine sayfayı yenilemen söyleniyor.
- Sayfa beklenmedik bir hatayla karşılaşırsa boş kalmak yerine taslağın kayıtlı olduğunu söyleyip bir yenileme düğmesi gösteriyor.
- Ayrışmış biçimde yapıştırılan harfler (macOS'ta sık görülür) birleştiriliyor; "Şehir" artık `S-ehir.pdf` olmuyor.
- Emojiler PDF'de boş kutu olarak çıkmıyor; PDF'de yer almıyor, Word ve Markdown'da duruyor.
- Gizlilik penceresi artık tema ve taslak kimliği dahil tarayıcıda tutulan her ayarı listeliyor.

### Güvenlik

- PDF kütüphanesinin bağımlılığı olan DOMPurify 3.5.1'e güncellendi. GDDForge etkilenen seçeneği hiç kullanmadığı için site açıkta değildi.

## [2.1.1] - 2026-12-01

### Değişti

- Açık temada yüzeyler birbirinden daha net ayrılıyor: sayfa biraz daha koyu, kenarlıklar ve alanlar belirgin, metin daha koyu, arka plandaki renk lekeleri daha soluk.

### Güvenlik

- Derleme sırasında kullanılan cross-spawn bağımlılığı, Windows'taki bir komut enjeksiyonu açığı için 7.1.2'ye güncellendi. Yayındaki site bundan etkilenmiyor.

## [2.1.0] - 2026-12-01

### Eklendi

- Açık tema. Üst çubuktaki güneş/ay düğmesiyle seçene kadar sistem ayarını izler.

### Düzeltildi

- Belge önizlemesindeki karakter adları artık harf harf bölünmüyor.
- Önizlemedeki motor, platform ve kitle etiketleri dar ekranlarda bütün olarak alt satıra geçiyor.
- Sahneler sorusundaki "(1–10)" tek satırda kalıyor.

## [2.0.1] - 2026-12-01

### Düzeltildi

- Hiçbir AI sağlayıcısına ulaşılamadığında uygulama artık "hepsi sınıra takıldı" demiyor; ulaşılamadığını söylüyor ve olası sebepleri sayıyor. Bu, Ollama çalışmıyorsa, `OLLAMA_ORIGINS` olmadan başlatıldıysa ya da tarayıcının yerel ağ izni verilmediyse geçerli.
- AI ayarlarındaki Ollama kartı `OLLAMA_ORIGINS`'i ve tarayıcının yerel ağ izni sorusunu anlatıyor.
- Sihirbazın son adımında artık "son adımda indirirsin" notu çıkmıyor.

### Değişti

- README, başlangıç sayfasındaki düğmeleri uygulamadaki adlarıyla anıyor ve Ollama için yerel ağ izni sorusunu anlatıyor.
- README görselleri ve paylaşım görseli güncel metni gösteriyor.

## [2.0.0] - 2026-12-01

İlk açık kaynak sürüm. Tamamen tarayıcıda çalışan, hesap ve arka uç sunucusu gerektirmeyen statik bir site olarak baştan yazıldı.

### Eklendi

- İki yazma yolu: dokuz adımlı sihirbaz ya da AI'nın soruları sorup belgeyi doldurduğu sohbet.
- Kendi anahtarınla (Google Gemini, OpenRouter, Groq) ya da Ollama ile yerel bir modelle isteğe bağlı AI. Birden çok sağlayıcı sıralanabilir; biri sınıra takılırsa sıradaki devreye girer.
- Sohbette AI'nın son değişikliğini geri alma.
- PDF (kapak, bağlantılı içindekiler sayfası ve sayfa numaralarıyla), Word, Markdown ve JSON olarak dışa aktarma. JSON yeniden içe aktarılabilir.
- Başlangıç sayfasında hazır bir örnek belge.

### Değişti

- Taslak ve AI anahtarları yalnızca tarayıcıda saklanıyor. Çerez yok, analiz aracı yok.

### Kaldırıldı

- 1.x sürümlerindeki sunucu tarafı AI ve bülten kaydı.

## 1.x: barındırılan uygulama (kullanımdan kalktı)

2.0.0'dan önce GDDForge, AI'sı sunucuda çalışan barındırılan bir uygulamaydı. 2.0.0 yayınlanınca kullanımdan kalktı; kodu bu repoda yok. Bu sürümler ilk yayınlandığında 1.0, 1.1 ve 1.2 olarak adlandırılmıştı; burada tam sürüm numaralarıyla yazılıyor.

### 1.2.0 - 2026-11-03

- Taslak tarayıcıda otomatik kaydediliyordu.
- AI özellikleri kullanılamadığında bir mesaj gösteriyor, istekler çok hızlı geldiğinde bir saat yerine kısa bir süre bekliyordu.
- AI istekleri için kullanım sınırları ve girdi boyutu denetimleri.

### 1.1.0 - 2026-06-23

- Beyin fırtınası modu: belge canlı dolarken AI ile sohbet.
- Sihirbaz ile beyin fırtınası arasında istenen an geçiş.
- Uygulama içinde sürüm notları ve gizlilik bildirimi.

### 1.0.0 - 2026-06-01

- Canlı önizlemeli dokuz adımlı sihirbaz.
- PDF ve Word olarak dışa aktarma.
- AI önerileri ve satır içi AI yardımcısı.
- Türkçe ve İngilizce arayüz.

[Yayınlanmadı]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.6...HEAD
[2.1.6]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.5...v2.1.6
[2.1.5]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.4...v2.1.5
[2.1.4]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.3...v2.1.4
[2.1.3]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.2...v2.1.3
[2.1.2]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/yunusatalay/gddforge-game-tool/releases/tag/v2.0.0
