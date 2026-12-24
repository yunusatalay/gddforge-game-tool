import type { CategoryId } from "./categories";
import type { SuggestionField } from "./suggestions";

/**
 * Turkish suggestion database. Mirrors SUGGESTIONS (same fields and buckets),
 * written the way a Turkish game designer would phrase them.
 */
export const SUGGESTIONS_TR: Record<SuggestionField, Partial<Record<CategoryId | "all", string[]>>> = {
  vision: {
    all: [
      "tekrar oynanabilirlik", "duygusal etki", "yeni oyunculara uygun", "akılda kalan anlar",
      "tatmin edici oyun döngüsü", "özgün kimlik", "adil zorluk", "ustalığı ödüllendirme",
    ],
    action: [
      "dövüş odaklı", "hızlı tempo", "yüksek beceri tavanı", "görkemli boss savaşları", "yüksek gerilim",
      "akıcı hareket", "güçlü vuruş hissi", "havalı bitirici hamleler", "arena düelloları", "sinematik öldürmeler",
      "adrenalin patlaması", "hızlı refleksler", "güç fantezisi", "zor ama adil", "kesintisiz akış",
    ],
    rpg: [
      "karakter gelişimi", "dallanan hikâye", "derin lore", "oyuncu seçimleri", "parti dinamikleri",
      "build kurma", "ahlaki ağırlık", "tepki veren dünya", "yoldaş bağları", "destansı ölçek",
      "gizli sırlar", "fraksiyon siyaseti", "kişisel hikâye", "açık keşif", "kalıcı seçimler",
    ],
    puzzle: [
      "aha anları", "zarif kurallar", "beyin yakan", "minimalist tasarım", "sakin tempo",
      "yaratıcı düşünme", "kural keşfi", "yerine oturma hissi", "süre baskısı yok", "zen akışı",
      "mantıksal derinlik", "özgün çözümler", "tek mekanik", "kademeli ustalık",
    ],
    strategy: [
      "derin taktik", "asimetrik fraksiyonlar", "uzun vadeli planlama", "makro ve mikro",
      "anlamlı seçimler", "geri dönüş şansı", "yüksek tekrar değeri", "kendiliğinden doğan stratejiler",
      "taş-kâğıt-makas dengesi", "kaynak kıtlığı", "diplomatik derinlik", "savaş sisi gerilimi",
    ],
    casual: [
      "aç ve oyna", "5 dakikalık oturumlar", "keyifli döngü", "sosyal kancalar",
      "az zaman isteyen", "anında eğlence", "günlük rutin", "sevimli estetik", "sıcak atmosfer",
      "tek elle oynanır", "tutorial gerektirmez", "paylaşılabilir zaferler",
    ],
    adventure: [
      "dünya keşfi", "çevresel anlatım", "merak ve keşif", "sinematik anlar",
      "zengin atmosfer", "merakı ödüllendirme", "gizli yerler", "ikonik yapılar",
      "kişisel yolculuk", "mit ve efsane", "ölçek hissi", "sessiz hayranlık",
    ],
    horror: [
      "dehşet atmosferi", "savunmasızlık", "psikolojik gerilim", "yalnızlık",
      "sinsi huzursuzluk", "bilinmeyen tehditler", "kırılgan kahraman", "sürekli tedirginlik",
      "kıt kaynaklar", "güvenilmez gerçeklik", "body horror", "yavaş tırmanan korku",
    ],
    simulation: [
      "sandbox özgürlüğü", "kendiliğinden oluşan hikâyeler", "sistemik derinlik", "yaratıcı ifade",
      "kurcalamaya açık", "uzun vadeli hedefler", "kaybetme yok", "rahat üretkenlik",
      "mod dostu", "sınırsız özelleştirme", "izle ve ayarla", "yaşayan dünya",
    ],
    indie: [
      "özgün sanat tarzı", "kişisel anlatı", "dar kapsam", "deneysel döngü",
      "yaratıcının imzası", "el yapımı his", "kısa ve yoğun", "tek cesur fikir",
      "festival favorisi", "kült cazibe", "türü ters yüz etme",
    ],
  },
  mechanics: {
    all: [
      "ilerleme sistemi", "geri bildirim döngüleri", "zorluk eğrisi", "tutorial temposu",
      "kayıt sistemi", "erişilebilirlik ayarları", "titreşim geri bildirimi", "hassas kontroller",
    ],
    action: [
      "dodge", "parry", "kombo sistemi", "stamina", "lock-on", "i-frame", "silah çeşitliliği",
      "karşı saldırı", "kusursuz blok", "havada kombolar", "infaz hamleleri", "duvar zıplama",
      "dash iptali", "öfke modu", "bullet time", "elemental hasar",
    ],
    rpg: [
      "yetenek ağacı", "loot tabloları", "diyalog seçimleri", "envanter", "seviye atlama", "crafting", "görev günlüğü",
      "itibar sistemi", "sınıf sistemi", "talent puanları", "ekipman setleri", "büyüleme",
      "yoldaş yapay zekâsı", "romantik seçenekler", "hızlı seyahat", "yan görevler", "dünya haritası",
    ],
    puzzle: [
      "ipucu sistemi", "geri al/sar", "bölüm seçimi", "fizik kuralları", "kuralların tanıtımı",
      "renk eşleştirme", "örüntü tanıma", "uzamsal döndürme", "blok kaydırma",
      "yer çekimini çevirme", "zaman döngüsü", "ayna mantığı", "zincirleme reaksiyonlar", "başarısızlıksız mod",
    ],
    strategy: [
      "savaş sisi", "kaynak ekonomisi", "teknoloji ağacı", "birimlerin birbirine üstünlüğü", "tur sınırı",
      "ikmal hatları", "diplomasi", "casusluk", "arazi bonusları", "moral sistemi",
      "üretim kuyruğu", "keşif birlikleri", "ittifak mekanikleri", "zafer koşulları",
    ],
    casual: [
      "günlük görevler", "match-3", "enerji sistemi", "liderlik tabloları", "seri ödülleri",
      "dokunma mekaniği", "kaydırma kontrolleri", "birleştirme mekaniği", "idle ilerleme",
      "kozmetik kilit açma", "arkadaş hediyeleri", "sezonluk etkinlikler",
    ],
    adventure: [
      "parkur ve ilerleme", "bulmaca engelleri", "koleksiyon eşyaları", "hızlı seyahat", "yoldaş yapay zekâsı",
      "tırmanma", "yüzme", "kancalı halat", "fotoğraf modu", "diyalog sistemi",
      "gizlilik bölümleri", "araç bölümleri", "lore notları",
    ],
    horror: [
      "akıl sağlığı göstergesi", "sınırlı envanter", "kısıtlı kayıt", "saklan ve kaç", "el feneri",
      "stamina ile koşu", "kilit açma", "bulmacalı kilitler", "cephane kıtlığı", "gürültü sistemi",
      "scripted korkular", "dinamik AI yönetmeni", "alternatif sonlar",
    ],
    simulation: [
      "otomasyon", "tedarik zincirleri", "ihtiyaç sistemi", "hava döngüleri", "mod desteği",
      "gece/gündüz döngüsü", "ekonomi simülasyonu", "ilişki sistemi", "yetenek kasma",
      "plan paylaşımı", "arazi şekillendirme", "prosedürel üretim", "ticaret",
    ],
    indie: [
      "roguelite run", "permadeath", "meta ilerleme", "hassas hareket",
      "tek tuş kontrol", "asimetrik çok oyunculu", "ortak ekran", "twin-stick",
      "ritim zamanlaması", "deste kurma", "dallanan anlatı",
    ],
  },
  story: {
    all: [
      "kahramanın gelişimi", "ana çatışma", "tematik soru", "akıl hocası",
      "rakip karakter", "ahlaki belirsizlik", "sürpriz son", "kalabalık kadro",
    ],
    action: [
      "intikam hikâyesi", "savaşçının yolculuğu", "imparatorluğun çöküşü", "kader düellosu",
      "ezilenin yükselişi", "kan davası", "son direniş", "turnuva hikâyesi", "kurtarma görevi",
      "dost ihaneti", "kadim düşmanın dönüşü", "kahramanın kefareti",
    ],
    rpg: [
      "seçilmiş kişi klişesi", "ahlaki ikilemler", "parçalanmış krallık", "kadim kehanet", "kefaret hikâyesi",
      "kayıp varis", "karanlık lordun yükselişi", "kıyamet tehdidi", "siyasi entrika",
      "seçilmiş aile", "yasak aşk", "zamana karşı yarış", "hafıza kaybı",
    ],
    puzzle: [
      "soyut anlatı", "günlük parçaları", "doğrusal olmayan anlatım", "sessiz kahraman",
      "rüya mantığı", "güvenilmez anlatıcı", "hafıza bulmacası", "mektuplaşma",
      "bilim insanının defteri", "hayalet hikâyesi", "çocuğun gözünden",
    ],
    strategy: [
      "bir ulusun yükselişi", "taht savaşı", "keşifler çağı", "ittifak ihaneti",
      "kuruluş efsanesi", "iç savaş", "sömürge gerilimi", "dinî bölünme",
      "ticaret imparatorluğu", "soğuk savaş", "kırılgan barış",
    ],
    casual: [
      "neşeli", "cozy gündelik hayat", "romantik komedi", "seçilmiş aile",
      "kasaba gizemi", "yaz tatili", "sıfırdan başlamak", "dükkân işletmek",
      "evcil dostlar", "festival mevsimi",
    ],
    adventure: [
      "büyüme hikâyesi", "kayıp medeniyet", "hazine avı", "mitlerin yeniden anlatımı",
      "ilk temas", "eve dönüş yolculuğu", "sürgün kahraman", "yasak ada",
      "gökyüzü krallığı", "su altı diyarı", "paralel dünya",
    ],
    horror: [
      "perili mekân", "okült ritüel", "kaybolan bir yakın", "amnezi", "sinsi yozlaşma",
      "lanetli nesne", "uyku felci", "doppelgänger", "kozmik kayıtsızlık",
      "kasabanın sırrı", "terk edilmiş tesis", "şeytanla anlaşma",
    ],
    simulation: [
      "miras bırakmak", "aile destanı", "kariyer basamakları", "yerleşimcilerin hikâyesi",
      "sıfırdan zirveye", "harabeleri yeniden inşa", "çiftlik kurmak", "şehir yönetmek",
      "gezegen keşfi", "atadan kalma ev",
    ],
    indie: [
      "kişisel anı", "metaforik yolculuk", "gerçeküstü rüya dünyası",
      "yasla yüzleşme", "queer aşk hikâyesi", "göçmen deneyimi",
      "ruh sağlığı alegorisi", "savaş karşıtı masal", "kapitalizm hicvi",
    ],
  },
  ui: {
    all: [
      "ana menü", "duraklatma menüsü", "ayarlar", "tutorial katmanı", "erişilebilirlik seçenekleri",
      "renk körlüğü modları", "altyazı ayarları", "tuş atama", "kayıt yuvası ekranı",
    ],
    action: [
      "can barı", "stamina barı", "kombo sayacı", "hasar sayıları", "nişangah",
      "mermi sayacı", "cooldown göstergeleri", "lock-on işareti", "hitmarker", "kill feed",
      "boss can barı", "düşük can efekti", "silah çarkı",
    ],
    rpg: [
      "envanter ızgarası", "yetenek ağacı ekranı", "diyalog çarkı", "görev takibi", "mini harita",
      "karakter sayfası", "dünya haritası", "günlük", "ansiklopedi", "ekipman ekranı",
      "itibar paneli", "crafting arayüzü", "tüccar ekranı",
    ],
    puzzle: [
      "bölüm ızgarası", "hamle sayacı", "geri al butonu", "ipucu simgesi", "bölüm seçme haritası",
      "ilerleme yıldızları", "zamanlayıcı (opsiyonel)", "renk açıklaması", "kural hatırlatıcı",
    ],
    strategy: [
      "kaynak HUD'u", "mini harita", "komut paneli", "teknoloji ağacı ekranı", "inşa menüsü",
      "birlik listesi", "diplomasi ekranı", "üretim kuyruğu", "olay günlüğü", "zafer takibi",
    ],
    casual: [
      "enerji göstergesi", "günlük ödül penceresi", "mağaza ekranı", "liderlik tablosu",
      "arkadaş listesi", "hediye kutusu", "bölüm seçimi", "güçlendirici çubuğu", "seri sayacı",
    ],
    adventure: [
      "pusula", "hedef işaretçisi", "fotoğraf modu", "günlük", "lore kodeksi",
      "hızlı seyahat haritası", "koleksiyon takibi", "diyalog altyazıları", "etkileşim ipuçları",
    ],
    horror: [
      "kalp atışı göstergesi", "fener pili", "akıl sağlığı efekti", "HUD'suz mod",
      "nefes göstergesi", "yara göstergesi", "gürültü göstergesi", "günlük ekranı",
    ],
    simulation: [
      "inşa menüsü", "istatistik paneli", "takvim", "bildirim akışı", "bol tooltip'li arayüz",
      "grafikler", "ihtiyaç simgeleri", "hız kontrolleri", "filtre katmanları", "blueprint modu",
    ],
    indie: [
      "diegetic arayüz", "minimal HUD", "elle çizilmiş simgeler", "menüsüz tasarım", "tek ekran arayüz",
      "yalnızca metin arayüzü", "ortam anlatımı",
    ],
  },
  goals: {
    all: [
      "wishlist sayısı", "80+ inceleme puanı", "basında yer alma", "topluluk büyüklüğü",
      "Discord üye sayısı", "yayıncıların ilgisi", "kulaktan kulağa", "çıkış sonrası güncellemeler",
    ],
    action: [
      "%40+ bitirme oranı", "boss sonrası elde tutma", "beceri öğrenme eğrisi",
      "speedrun topluluğu", "no-hit run'lar", "DLC satın alma oranı", "ortalama 30+ dk oturum",
    ],
    rpg: [
      "%30+ ana hikâye bitirme", "ortalama 25+ saat oynanış", "build çeşitliliği",
      "NG+ katılımı", "mod benimsenmesi", "paylaşılan lore videoları", "DLC satın alma oranı",
    ],
    puzzle: [
      "bulmaca çözme oranı", "15+ dk oturum süresi", "spoiler'sız ipucu kullanımı",
      "bölüm editörü kullanımı", "topluluk bulmacaları", "günlük görev serileri",
    ],
    strategy: [
      "30–60 dk maç süresi", "fraksiyon kazanma dengesi", "rekabetçi sıralama",
      "mod topluluğu", "izleyici ilgisi", "turnuvaya uygunluk",
    ],
    casual: [
      "%40+ D1 retention", "%20+ D7 retention", "ARPDAU hedefi", "viral katsayı",
      "%25+ yükleme dönüşümü", "reklam izlenme oranı", "IAP dönüşümü",
    ],
    adventure: [
      "%70+ harita tamamlama", "hikâye tamamlama oranı", "ekran görüntüsü paylaşımı",
      "fotoğraf modu kullanımı", "lore etkileşimi", "başarım avcıları",
    ],
    horror: [
      "saat başına korku anı", "yorumların tonu", "düşük rage-quit oranı",
      "yayıncı tepkileri", "let's play videoları", "devam oyunu talebi",
    ],
    simulation: [
      "ortalama 45+ dk oturum", "mod desteğinin benimsenmesi", "içerik üretici vitrinleri",
      "uzun vadeli satışlar", "ek paket benimsenmesi", "yaratıcı mod kullanımı",
    ],
    indie: [
      "festival seçkisi", "kült hayran kitlesi", "speedrun topluluğu",
      "basının gözdesi", "ödül adaylıkları", "tasarım konuşmaları",
    ],
  },
};
