# Değişiklik günlüğü

[English](CHANGELOG.md) · **Türkçe**

GDDForge'daki önemli değişiklikler. Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) kurallarına, sürüm numaraları [Anlamsal Sürümleme](https://semver.org/lang/tr/)'ye uyar:

- **MAJOR**: kayıtlı çalışmayı ya da uygulamanın kullanımını bozan değişiklikler. Örneğin eski kopyaların içe aktaramadığı bir JSON biçimi ya da kaldırılan bir özellik.
- **MINOR**: geri kalan her şeyi çalışır bırakan yeni özellikler.
- **PATCH**: düzeltmeler, metin ve belge değişiklikleri.

## [Yayınlanmadı]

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
- Emojiler PDF'te boş kutu olarak çıkmıyor; PDF'te yer almıyor, Word ve Markdown'da duruyor.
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

- Hiçbir AI sağlayıcısına ulaşılamadığında uygulama artık "hepsi sınıra takıldı" demiyor; ulaşılamadığını söylüyor ve olası sebepleri sayıyor. Bu, Ollama çalışmıyorsa, `OLLAMA_ORIGINS` olmadan başlatıldıysa ya da tarayıcının yerel ağ iznine izin verilmediyse geçerli.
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

[Yayınlanmadı]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.3...HEAD
[2.1.3]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.2...v2.1.3
[2.1.2]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/yunusatalay/gddforge-game-tool/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/yunusatalay/gddforge-game-tool/releases/tag/v2.0.0
