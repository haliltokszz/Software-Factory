# Başka bir Windows makinesinde Factory kurulumu

Bu rehber, 3 Ekim 2026 tarihli onaylı A+ tasarımını ve 3 Ekim tarihli uygulama planını özetler. Tasarım `2026-10-03-ai-software-factory-design.md`, SHA256 `2445c31538aa99e6f531f54705cb059c7df5313aeccaeb5b48bfd78ff9259906`. Uygulama planı `2026-10-03-ai-software-factory-implementation-plan.md`, SHA256 `de20eb97b125ad005c200367f0ae2cb8a16571220299552ddf649df21d281f1c`. [6 Ekim tarihli yerel Windows A planı](../../docs/superpowers/plans/2026-10-06-windows-a-permissions.md) bu makinede daha sonra onaylanmış okuma sınırını uygular. Windows A, A+ tasarımındaki varsayılan deny-by-default okuma sınırını bu makinede açıkça değiştirir. Aşağıdaki Windows kurulum ilkeleri bu kararı uygular. Repo dışındaki kaynak metinler kişisel yollar içerebilir ve bu kamuya açık repo rehberine kopyalanmamıştır.

## Factory çalışma modeli

- Factory yerel Codex içinde ve mevcut abonelik kimliğiyle çalışır. Ayrı sunucu, özel runner veya ücretli API varsayılmaz.
- GitHub Issues tek iş kaynağı, GitHub Projects portföy görünümüdür. Birden fazla ürün repoyu aynı paket yönetebilir.
- CTO 1 yatırım kararını, CTO 2 davranış ve geliştirme kapsamını, CTO 3 de tam adayın ortama yayın kararını verir. Üçüncü kapıda son merge/yayın insandadır.
- Fikir araştırması ile mevcut ürün işinin girişi farklıdır. Masa başı araştırma gerçek talebi kanıtlamaz.
- Ürün başına en az bir repo, gerçek kabul komutları ve yayın tetikleyicisi onboarding edilmeden `Ready` kabul edilmez.
- Portföyde tek aktif geliştirme paketi tutulur. Uyanış, quota, iş sahibi ve tam kuyruk gözlemi olmadan worker başlatılmaz.
- Onaylı scope Issue, sürüm ve ham dosya SHA256 ile bağlanır. Scope değişirse CTO 2 tekrarlanır. Son merge/yayın için CTO 3 gerekir.

## Windows A izinleri

Windows sandbox elevated çalışma modu, Codex'in bu makinadaki zorunlu kök okuma önkoşulunu karşılar. Bu seçimin bedeli, proje çalışma alanının dışındaki yerel dosyaların da okunabilir olabilmesidir. Aşağıdakiler uygulama düzeyinde ayrıca yasaklanır.

- Kimlik bilgisi kökleri, gizli bilgi saklama yerleri ve kişisel klasörler açıkça erişime kapatılır.
- Factory ve kayıtlı ürün repolarında `.env`, `*.env` ve `.env.*` yolları yasaktır. Kök ve altı dizin seviyesi taranır. Daha derin, sonradan oluşmuş veya henüz kaydedilmemiş repodaki dosyalar için yeniden değerlendirme gerekir.
- Default branch, merge, yayın, Factory politika/konfigürasyon ve insan onayı dosyaları ürün implementer kapsamına verilmez.
- Coordinator ve reviewer salt okunurdur. Test author ve implementer da yazma bağı gerçekten kanıtlanana kadar mevcut read-only reviewer profilinde kalır. İki yazma yüzeyinin birbirinden ayrıldığı native görev bağlamında doğrulanamazsa yönetilen yazım açılmaz.
- Shell, GitHub, browser, MCP ve diğer uygulama izinleri dosya izinlerinden ayrı kabul edilir. RTK veya prompt kuralı native sınır kanıtı değildir.

TOML parçası, mevcut konfigürasyona eklenecek şekli gösterir. Tek başına tam profil veya native izin kanıtı değildir. `<factory-root>` ve `<product-root>` değerlerini hedef makinedeki gerçek repolarla değiştir. Gerçek config, onaylı hedef kapsamına göre ayrı ayrı incelenir.

```toml
[permissions.factory-coordinator.filesystem]
":root" = "read"
glob_scan_max_depth = 6
"C:/Users/<user>/.ssh" = "deny"
"C:/Users/<user>/.aws" = "deny"
"C:/Users/<user>/Documents" = "deny"

[permissions.factory-coordinator.filesystem."<factory-root>"]
"." = "read"
".env" = "deny"
"**/*.env" = "deny"
"**/.env.*" = "deny"

[permissions.factory-coordinator.filesystem."<product-root>"]
"." = "read"
".env" = "deny"
"**/*.env" = "deny"
"**/.env.*" = "deny"

[permissions.factory-reviewer]
extends = "factory-coordinator"
```

Bu örnek sınanmış profil veya blanket güvenlik garantisi değildir. `<user>` ve repo konumları düzenlenmeli, gerçek client sürümünde deny kapsamı davranış testiyle kontrol edilmelidir. Kaynağı mevcut onaylı konfigürasyondan başka repo için kopyalamak veya yeni path/izin eklemek yeni insan kararı gerektirebilir.

## Bu makineye özgü kurulum

Repo içindeki `.codex/config.toml`, `projects.json` ve yerel `FACTORY_ROOT` Windows kullanıcı yolu ve beş ürün checkout'u için hazırlanmıştır. Başka makinede ürün yolları, repo remote adları, gerçek default branch, test komutları, çalışma dizinleri ve yayın tetikleyicileri yeniden incelenir. `projects.json` onaylı kanıtla güncellenir; bilinmeyenler `unverified`/`unknown` kalır.

Codex'in projeyi güvenilir ve aktif görmesi, `.codex` katmanını yüklemesi ve `factory` skill'ini seçmesi ayrı ayrı doğrulanır. Agent TOML dosyasının bulunması, agent'ın çağrıldığını veya erişiminin dar olduğunu göstermez. Hedef ortamda config yüklemesi, skill keşfi, gerçek rol seçimi, test/ürün dosya sahipliği, App/MCP araç yüzeyi, GitHub yetkisi ve iş sahipliği için ayrı kabul kaydı gerekir.

İlk doğrulama read-only `$factory durum` çağrısıdır. Managed iş için GitHub Issue, dondurulmuş iş paketi, doğrudan insan onayı, tam WIP/owner gözlemi, bağlı worktree/candidate ve native izin testleri gerekir. Örnekli test/ürün yazım bağları kanıtlanmadan test author veya implementer yazmaya başlamaz. Heartbeat ilk kurulumda PAUSED kalır. Bu rehber kendisi erişim, Issue, pilot, zamanlanmış iş veya yayın yetkisi yaratmaz.

## RTK ve kısa teşhis çıktısı

Windows native probu, `PATH` içindeki `rtk.exe` dosyasının mutlak yolunu Codex'e tek argüman olarak verir. Türkçe harfli bir `PATH` girdisi, `where.exe` çıktısı UTF-8 metin olarak çözümlendiğinde bozulabiliyordu. Çözümleme Windows `PATH` değerini doğrudan kullanır. RTK bulunamazsa prob durur. [Unicode yol regresyonu](../../verification/native-probes.test.mjs)

RTK izinli bir teşhisi çalıştıramadığında, koordinatör alt ajana hangi alanları döndüreceğini baştan söyler. Örneğin test çalıştırmasında `exitCode`, başarılı ve başarısız test sayıları, ilk hata ve ham rapor yolu yeterlidir. Alt ajan mevcut komutu çalıştıran, sonucu yerelde işleyen ve yalnız bu alanları yazan bir script kullanır. Başarısızlıkta gerçek çıkış kodunu korur. Ham kanıt gerekiyorsa işin izinli kanıt dizinine yazılır ve özetten erişilir. Yönetilen kabul kontrolü onaylı argv ile yürütülür ve ham çıktı kaydı mevcut teslim sözleşmesine girer. [Code Mode](https://www.philschmid.de/code-mode) · [Teslim kanıtı](../../verification/delivery.md)

## Kayıtlı kaynaklar

- `factory-policy.md` işletim kapıları ve mevcut sınırları kaydeder.
- `projects.json` sadece bu checkout'ta henüz doğrulanmamış veya doğrulanmış ürün/repo değerlerini listeler.
- `verification/acceptance.md` tarihli test ve native gözlemleri birbirinden ayırır.
- [ChatGPT izin referansı](https://learn.chatgpt.com/docs/permissions)
- [Subagent ayar referansı](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [Codex config referansı](https://learn.chatgpt.com/docs/config-file/config-reference)
