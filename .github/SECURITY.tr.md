# Güvenlik politikası

[English](SECURITY.md) · **Türkçe**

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
- Kullanıcının kendi cihazında, tarayıcının deposundan anahtarların okunması (bkz. [docs/architecture.tr.md](../docs/architecture.tr.md#bilinen-sınırlar) içindeki bilinen sınırlar)
