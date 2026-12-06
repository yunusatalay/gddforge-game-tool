# Katkı verme

[English](CONTRIBUTING.md) · **Türkçe**

GDDForge'a ilgin için teşekkürler!

## Kurulum

[Node.js](https://nodejs.org) 24.15 ya da daha yeni bir sürüm gerekir.

```bash
npm install
npm run dev        # http://localhost:8080
```

Ortam değişkeni ya da gizli anahtar gerekmez. AI özelliklerini denemek için uygulamadaki **AI bağla** düğmesinden ücretsiz bir anahtar bağla.

## Pull request açmadan önce

Şu komutların hatasız çalıştığından emin ol. CI da aynı denetimleri yapar.

```bash
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.node.json --noEmit
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

## İlkeler

- **Sunucusuz kalmalı.** GDDForge statik bir site olarak kalmalı: sunucu yok, analitik yok, izleme yok.
- **AI isteğe bağlı kalmalı.** Sihirbaz ve dışa aktarma AI bağlantısı olmadan da çalışmalı; AI özellikleri bağlantı yokken sorun çıkarmadan devre dışı kalmalı. Geçiş ve bekleme kurallarının işlemesi için AI çağrılarını `src/lib/ai/client.ts` (`requestCompletion` ya da `completeJson`) üzerinden yap ve `AiError` durumunda bir yedek yol sun.
- **Model çıktısına güvenme.** Çıktıyı metin olarak göster, asla HTML olarak değil. Yapılandırılmış çıktıyı uzunluk sınırıyla yalnızca bilinen alanlara indir (`src/lib/chatMode.ts` içindeki `sanitizeUpdates`'e bak).
- **İki dil.** Kullanıcıya görünen her metnin Türkçesi ve İngilizcesi olmalı (`src/lib/i18n.ts`).
- **Yeni bir AI sağlayıcısı mı ekliyorsun?** `src/lib/ai/providers.ts` içine bir ön ayar ekle, uç noktanın tarayıcıdan gelen CORS isteklerini kabul ettiğini dene ve kökenini `src/lib/ai/csp.ts` dosyasına ekle (derlemenin `connect-src` listesi buradan gelir).
- **Gizli bilgileri asla commit'leme.** API anahtarları tarayıcıdaki AI ayarlarında durur; asla kodda, testlerde ya da ekran görüntülerinde olmamalı.
- **Pull request'leri küçük** ve odaklı tut, açıklamasını net yaz. Mantık değişikliklerine test, arayüz değişikliklerine ekran görüntüsü ekle.

Kodun nasıl bir araya geldiği [docs/architecture.tr.md](../docs/architecture.tr.md) belgesinde anlatılıyor.

## Sürümler ve yayınlar

GDDForge [Anlamsal Sürümleme](https://semver.org/lang/tr/) kullanır:

- **MAJOR:** kayıtlı çalışmayı ya da kullanımı bozan değişiklikler.
- **MINOR:** yeni özellikler.
- **PATCH:** düzeltmeler ve metin değişiklikleri.

Değişikliğin için [CHANGELOG.md](../CHANGELOG.md) ve [CHANGELOG.tr.md](../CHANGELOG.tr.md) dosyalarında **Yayınlanmadı** başlığının altına bir satır ekle.

Yayın sırasında bu satırlar yeni bir sürüm başlığının altına taşınır. Aynı sürüm ve tarih iki yere daha yazılır:

- `package.json` (`npm version <x.y.z> --no-git-tag-version`)
- `src/lib/changelog.ts`: en üste yeni bir kayıt olarak. Uygulama sürüm notlarını buradan gösterir.

Bir test bu üçünün tutarlı olduğunu denetler. Etiket `main` üzerinde `v<x.y.z>` olur.

## Hata ve fikir bildirme

Issue şablonlarını kullan ve [davranış kurallarına](CODE_OF_CONDUCT.tr.md) uy. Güvenlik sorunları için herkese açık issue açmak yerine [SECURITY.tr.md](SECURITY.tr.md) dosyasındaki adımları izle.

Katkı vererek katkının [MIT lisansı](../LICENSE) ile lisanslanmasını kabul etmiş olursun.
