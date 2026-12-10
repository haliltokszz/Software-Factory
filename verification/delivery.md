# Yerel teslim kanıtı

## Kontrolü çalıştır

```powershell
node verification/record-check.mjs --input work/check-input.json
```

Koordinatör `checkId`, `issue`, `packageVersion`, `repository`, mutlak `cwd`, sıralı `args` ve mutlak `outputDirectory` alanlarını doldurur. `registry`, `work`, mutlak `scopePath` ve doğrudan CTO 2 kararından doğruladığı `approvedScopeHash` alanlarını da ekler. `work.candidates` ile `work.checkpoint.worktrees` onaylı adayın repo, kanonik worktree yolu, dal ve HEAD kimliğini taşır. Kayıt dizini worktree içindeyse Git tarafından yok sayılan bir dizin seçilir.

Kayıtçı önce scope dosyasının ham SHA-256’sını ve `factory-checks` listesini doğrular. Seçilen yerel kontrolün argv ve çalışma dizini isteğe uymalıdır. Gerçek Git kökü, kayıtlı checkout ile ortak Git dizini, kayıtlı remote’un GitHub repo kimliği, dal, HEAD ve temizlik de eşleşmelidir. Uyuşmazlıkta CLI `BLOCKED` ve exit `2` verir. Kontrol programı başlatılmaz.

Yeni kontrollerde `args` doğrudan yürütülebilir dosya ve argümanlardan oluşur. Örneğin `["node","--test","test/checkout.test.mjs"]`. Windows’ta bir `.cmd` sarmalayıcıya gerek duyan araç için çalışma zamanını ve aracın giriş dosyasını argv içinde açıkça belirt. Eski `["proxy","node","--test",...]` kaydı `rtk proxy node --test ...` olarak çalışır. RTK bulunamazsa bu deneme başarısız kaydedilir. Başka argv kullanmak için kapsamı ve onayı yenile.

Her Issue, paket sürümü ve kapsam için tek bir koordinatör kontrollü kayıt dizini kullan. Kayıtçı komuttan önce sıradaki `attempt-00000001.json` dosyasını ayırır. Ardından UUID adlı sonuç `.json` ve aynı isim köküne sahip ham `.txt` çıktı ile denemeyi tamamlar. Git komut sonrasında okunamazsa sonuç gerçek child exit kodu ve çıktıyı korur. `snapshotError` belirsizliği gösterir ve CLI exit `1` verir. Başlatma kaydı olup sonuç eksikse denemeyi checkpoint’te bloke olarak tut.

## Deneme makbuzunu kaydet

```powershell
node verification/validate-delivery.mjs --ledger 'C:/work/job/runs'
```

Koordinatör gözlenen son deneme sırasını ve `{count, sha256}` makbuzunu aynı Issue checkpoint’ine kaydeder. SHA-256, sırayla her başlatma ve sonuç dosyasının ham hash çiftini bağlar. Yeni makbuzu kaydetmeden önce önceki checkpoint ve gözlenen yeni denemeyi karşılaştır. Kayıp veya değişmiş bir geçmişi yeniden mühürlemek yerine işin blocker’ını kaydet. Eski biçimdeki UUID dosyalarını tarihsel kanıt olarak sakla ve yeni doğrulama için yeni bir deneme dizini kullan.

## QA test yüzeyini dondur

QA, RED ya da mevcut davranış kanıtını teslim ettiğinde ve ürün uygulaması başlamadan önce koordinatör dondurmayı yapar.

```powershell
node verification/validate-delivery.mjs --freeze-tests work/qa-freeze-input.json
```

Girdi `registry`, `work`, `scopePath`, `approvedScopeHash`, `checkoutRoots`, `testSurfacePath` ve `testSurfacePaths` alanlarını taşır. `testSurfacePath` koordinatörün kanıt dizinindeki yeni manifestin mutlak yoludur. `testSurfacePaths` iş paketindeki her repo için QA yollarını gösterir. Örneğin `{"app":["tests/","config/test.json"]}` tüm `tests/` ağacını ve yalnız `config/test.json` dosyasını kapsar. Test keşfi ve fixture dizinlerini özyinelemeli seç. İş paketinde ayrı konumda bulunan test ayarlarını ve snapshot’ları da ekle.

Komut Issue, paket sürümü ve onaylı scope hash’i ile her reponun sıralı dosya yollarını ve ham SHA-256 değerlerini manifestte yazar. Çıkıştaki `sha256` değerini QA kanıtı ile birlikte yetkili Issue checkpoint’ine kaydet. Teslimde aynı değeri kullan. Fark saptanırsa önce QA’ya dön ve QA’nın yetkili yeni kanıtı olmadan yeni dondurma yapma.

## Teslim kanıtını doğrula

Koordinatör aşağıdaki girdiyi iş paketi, doğrudan insan onayı ve güncel yerel gözlemlerden hazırlar.

```powershell
node verification/validate-delivery.mjs --input work/delivery-input.json
```

| Alan | Kaynak |
| --- | --- |
| `registry` | Güncel `projects.json` içeriği |
| `work` | Yetkili Issue'dan okunan güncel WorkRecord |
| `scopePath` | Dondurulmuş CTO 2 spec dosyası |
| `approvedScopeHash` | Bağımsız doğrulanmış insan kararına bağlanan ham dosya SHA256 |
| `checkoutRoots` | Repo kimliğinden bağımsız gözlenmiş aday checkout kökünün mutlak yoluna eşleme |
| `testSurfacePath` | QA aşamasında üretilen manifestin mutlak yolu |
| `testSurfaceSha256` | QA dondurmasında bağımsız checkpoint’e kaydedilen ham manifest SHA-256’sı |
| `runsDirectory` | Recorder kayıt ve çıktılarının bulunduğu güvenilir mutlak dizin |
| `ledgerReceipt` | Koordinatörün bağımsız gözlediği son checkpoint makbuzu `{ "count": 1, "sha256": "…" }` |
| `runs` | Koordinatörün kronolojik olarak sakladığı `{ "checkId": "…", "recordFile": "<uuid>.json" }` kayıtları |
| `reviewReports` | Yetkili checkpoint’te kaydedilen `spec` ve `coding` rapor referansları. Her biri `{ "path": "<mutlak-yol>", "sha256": "<ham-rapor-hash>" }` biçiminde |

CLI önce manifestin kimliğini ve kayıtlı hash’ini doğrular. Aynı yolları aday checkout’ta tekrar tarar. Dosya eklenirse, eksilirse, adı veya byte’ları değişirse ya da yol doğrulanamazsa exit `1` verir. Sonra diskteki tüm başlatma, sonuç ve çıktı kayıtlarını doğrular. Sıra, üye listesi ve makbuz aynı defteri göstermelidir. Her zorunlu yerel kontrol için son deneme geçmelidir. Tam bir başarısız denemeden sonraki başarı, eski deneme kayıtları da defterdeyken değerlendirilir. Koordinatör güncel checkout/HEAD ve makbuzun kaynağını bağımsız doğrular.

Doğrulayıcı, scope byte hash'ini ve `factory-checks` listesini, onaylı check kimliğini, gerçek checkout içindeki canonical cwd'yi, tam ve sıralı argv'yi, Issue/sürüm/repo/aday SHA'sını, temiz checkout ve komut sonucunu, ham `.txt` SHA256'sını denetler. Eksik veya başarısız son kayıt teslimi bloke eder. CI ya da manuel kontrol gerekiyorsa sağlayıcı ve gözlem kanıtı ayrı incelenir. Yerel CLI bunlar yerine başarı vermez.

İki inceleme kararı da `pass` olmalıdır. CLI gerçek JSON raporlarının ham SHA-256’sını checkpoint’le, Issue ve paket sürümünü WorkRecord’la, spec ve QA hash’lerini doğrulanmış dosyalarla ve aday setini her reponun SHA/artifact kimliğiyle karşılaştırır. Eksik, değişmiş veya eski karar exit `1` verir. Koordinatör reviewer kaynağını, ürün talimatı kanıtını ve mevcut aday checkout’larını bağımsız doğrular. CTO 3 yayın kararı insandadır. [Rapor biçimi](../docs/agents/review.md#spec-and-coding-decisions).

## PR walkthrough

Review ve CTO 3 paketi için EARS tablosundaki her kabul kimliğini onaylı `factory-walkthrough` bloğuna bağla. Bu blok PR için planlanan Git merge-base’i ve her kabul ölçütünün sabit test sonuç satırını taşır. Reviewer gerçek PR karşılaştırmasının aynı tabana dayandığını ve sonuç satırının çalışan hedef teste ait olduğunu kontrol eder. [İş paketi](../templates/work-package.md)

```powershell
node verification/validate-delivery.mjs --walkthrough work/walkthrough-input.json
```

Girdi, mevcut teslim alanlarına ek olarak `walkthrough.rows` listesini taşır. Her satır `{ "acceptanceId": "AC-01", "path": "src/focus.cjs", "line": 3, "side": "new", "recordFile": "<uuid>.json" }` biçimindedir. `new` adayda eklenen satırı, `old` tabandan kaldırılan satırı gösterir. `recordFile` onaylı check’in son doğrulanmış denemesidir. CLI gerçek Git farkını ve ham test çıktısını okur. Başarılı doğrulamada Markdown tabloyu yazdırır. Eksik AC, gerçek değişiklik olmayan satır, farklı HEAD, eski deneme veya görünmeyen test sonucu exit `1` verir.

PR metninde diff satırı için aynı SHA’daki kalıcı dosya bağlantısını ve test için PR inceleyicisinin açabildiği kanıt bağlantısını kullan. Yerel CLI çıktısındaki kayıt adı ve sonuç satırı bu bağlantıları doğrulamaya yarar. [PR şablonu](../templates/pull-request.md)
