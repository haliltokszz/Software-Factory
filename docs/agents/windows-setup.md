# Başka bir Windows makinesinde Factory kurulumu

Bu rehber, 3 Ekim 2026 tarihli onaylı A+ tasarımını ve 3 Ekim tarihli uygulama planını özetler. Tasarım `2026-10-03-ai-software-factory-design.md`, SHA256 `2445c31538aa99e6f531f54705cb059c7df5313aeccaeb5b48bfd78ff9259906`. Uygulama planı `2026-10-03-ai-software-factory-implementation-plan.md`, SHA256 `de20eb97b125ad005c200367f0ae2cb8a16571220299552ddf649df21d281f1c`. [6 Ekim tarihli yerel Windows A planı](../../docs/superpowers/plans/2026-10-06-windows-a-permissions.md) bu makinede daha sonra onaylanmış okuma sınırını uygular. Windows A, A+ tasarımındaki varsayılan deny-by-default okuma sınırını bu makinede açıkça değiştirir. Aşağıdaki Windows kurulum ilkeleri bu kararı uygular. Repo dışındaki kaynak metinler kişisel yollar içerebilir ve bu kamuya açık repo rehberine kopyalanmamıştır.

## Sıfırdan kişisel kurulum

Adımları arkadaşının Windows oturumunda, kendi Codex ve GitHub hesaplarıyla uygula. Her PowerShell bloğu başarılı olduktan sonra bir sonrakine geç.

### 1. Windows araçlarını kur

Codex masaüstü uygulamasını kur ve oturum aç. PowerShell’de eksik araçların komutlarını çalıştır. Python, CTO 2 diyagramlarının yerel kontrolü için gerekir. RTK, Context Mode ve kod grafiği araçları isteğe bağlıdır. [Codex Windows](https://developers.openai.com/codex/windows)

~~~powershell
winget install --exact --id Git.Git
winget install --exact --id OpenJS.NodeJS.LTS
winget install --exact --id GitHub.cli
winget install --exact --id Python.Python.3.13
~~~

Yeni bir PowerShell aç ve sürümleri kontrol et. `codex` komutu bulunamazsa `npm.cmd install --global @openai/codex` çalıştırıp terminali yeniden aç. [Codex CLI](https://developers.openai.com/codex/cli)

~~~powershell
git --version
node --version
gh --version
py -3 --version
codex --version
~~~

### 2. GitHub’a giriş yap ve kaynak Factory’yi klonla

Tarayıcı onayını arkadaşın kendi GitHub hesabıyla tamamlasın. Kaynak depo `upstream` adıyla gelir. Kişisel Factory deposu adım 5’te `origin` olur. [GitHub CLI giriş](https://cli.github.com/manual/gh_auth_login)

~~~powershell
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git --hostname github.com
gh auth status --hostname github.com

$owner = gh api user --jq .login
$factoryRepo = "$owner/Software-Factory"
$reposRoot = Join-Path $env:USERPROFILE 'source\repos'
New-Item -ItemType Directory -Force -Path $reposRoot | Out-Null
Set-Location $reposRoot
git clone --origin upstream https://github.com/haliltokszz/Software-Factory.git
Set-Location .\Software-Factory
$factoryRoot = (Get-Location).Path.Replace('\', '/')
~~~

Başka bir depo adı veya organizasyon kullanılacaksa `$factoryRepo` değerini gerçek `owner/repo` adıyla değiştir.

### 3. Ürün deposunu yerel checkout’a bağla

`$productRepo` örneğini ürünün gerçek GitHub reposuyla değiştir. Ürün zaten klonlandıysa `$productRoot` için mevcut yolu kullan ve klon komutunu atla.

Elinde yalnız bir fikir varsa ürün klonlama adımını atla ve sonraki adımda `entry: "idea"` kaydı aç.

~~~powershell
$productRepo = 'SENIN_GITHUB_KULLANICIN/urun-uygulamasi'
$productId = 'urun'
$productRoot = Join-Path $reposRoot 'Urun-Uygulamasi'
gh repo clone $productRepo $productRoot
git -C $productRoot rev-parse --show-toplevel
git -C $productRoot remote get-url origin
gh repo view $productRepo --json nameWithOwner,defaultBranchRef,viewerPermission
$factoryRoot
$factoryRepo
~~~

### 4. Factory kayıtlarını düzenle ve test et

| Dosya | Yeni makinede düzenlenecek alanlar |
| --- | --- |
| [`projects.json`](../../projects.json) | `factory.localPath` için `$factoryRoot`, `factory.repository` için `$factoryRepo`, `remoteName` için `origin`, `defaultBranch` için `main`. Gerçek Codex proje ID’si ve GitHub Projects pano URL’si bilinmiyorsa `null` kullan. Örnek ürünleri kendi ürünlerinle değiştir. |
| [Issue takibi](issue-tracker.md) | Depo ismi ve örnek komutlardaki `--repo` değerleri arkadaşının **Factory reposuna** işaret etsin. Her ürün kendi Git deposunda durur. Portföy işleri Factory deposunun Issues alanında tutulur. |
| [`factory-policy.md`](../../factory-policy.md) | `factory:product:…` listesini yeni ürün kimlikleriyle eşleştir. |
| [`.codex/config.toml`](../../.codex/config.toml) | Kişisel ve kimlik bilgisi yollarındaki `deny` girdilerini hedef hesabın gerçek yollarına uyarla. Mutlak ürün yolu tablolarını kendi checkout’larınla değiştir. Ortam dosyası engellerini, rollerin salt okunur başlangıcını ve ağ sınırını koru. [Windows A izinleri](#windows-a-izinleri) |

`products` dizisine eklenebilecek bir ürün örneği aşağıda. GitHub sonucu ile ürün checkout’unu eşleştirip yolu, repo adını, varsayılan dalı ve teknoloji yığınını doldur. Bir ürünün birden çok deposu varsa aynı `repositories` dizisine ayrı `id` değerleriyle ekle. Fikir aşamasındaki ürün için `entry: "idea"`, `briefRef: null` ve `repositories: []` kullan.

~~~json
{
  "id": "urun",
  "name": "Ürün",
  "entry": "existing",
  "repositories": [
    {
      "id": "urun-app",
      "localPath": "C:/Users/KULLANICI/source/repos/Urun-Uygulamasi",
      "repository": "SENIN_GITHUB_KULLANICIN/urun-uygulamasi",
      "remoteName": "origin",
      "defaultBranch": null,
      "stack": "nextjs",
      "verificationCommands": [],
      "releaseTrigger": "unknown",
      "access": "unverified"
    }
  ]
}
~~~

Test komutları, erişim ve yayın tetikleyicisini gerçek kanıt geldikçe güncelle. Ürün talimatları ürün reposunda kalır. Factory kökünde aşağıdaki komutu çalıştır. PowerShell yürütme politikası betiği durdurursa `node scripts/setup.mjs --verify` kullan.

~~~powershell
.\scripts\setup.ps1 --verify
~~~

### 5. Kişisel GitHub Factory reposunu oluştur

Git kimliği örneklerini arkadaşının GitHub adı ve e-posta adresiyle değiştir. İsterse GitHub `noreply` adresini kullan. `git diff` çıktısındaki dört uyarlamayı gözden geçirdikten sonra commit ve push adımlarını çalıştır.

~~~powershell
git config --local user.name "GIT_ADI"
git config --local user.email "GIT_EPOSTASI"
git diff --check
git diff
git add -- projects.json .codex/config.toml docs/agents/issue-tracker.md factory-policy.md
git commit -m "Configure personal Software Factory"
gh repo create $factoryRepo --private --source . --remote origin --push
git remote -v
gh repo view $factoryRepo --json nameWithOwner,hasIssuesEnabled,defaultBranchRef
~~~

Arkadaşının GitHub’da zaten **boş** bir Factory reposu varsa `gh repo create` yerine `git remote add origin "https://github.com/$factoryRepo.git"` ve `git push -u origin main` çalıştır. Sonuçta `origin` kişisel depoya gitmeli, Issues açık ve varsayılan dal `main` olmalı. [GitHub CLI repo oluşturma](https://cli.github.com/manual/gh_repo_create)

### 6. Skill’leri ve kod keşfini hazırla

Yapacağın işe uygun [Factory skill’lerini](../../README.md#factory-skillleri) kur. Kod keşfine doğrudan Git, kaynak ve test dosyalarıyla başlayabilirsin. Arama ve çıktı araçları için [Code Mode ve opsiyonel araçlar](../../README.md#code-mode-ve-opsiyonel-araçlar) bölümüne bak.

<details>
<summary>İsteğe bağlı Codebase Memory kurulumu</summary>

Projenin resmî kurucusunu geçici dizine indir ve çalıştırmadan önce incele. Kurucu, desteklenen istemcilerde MCP kaydı ve entegrasyon dosyaları ekler. [Codebase Memory Windows kurulumu](https://github.com/DeusData/codebase-memory-mcp#installation)

~~~powershell
$cbmInstaller = Join-Path $env:TEMP 'codebase-memory-install.ps1'
Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/install.ps1' -OutFile $cbmInstaller
notepad.exe $cbmInstaller
~~~

~~~powershell
Unblock-File -LiteralPath $cbmInstaller
& $cbmInstaller
~~~

Yeni terminal aç. `codebase-memory-mcp --version` ve `codex mcp list` ile sunucu kaydını doğrula. Factory profilinde standart çalıştırılabilir dosya adı `codebase-memory-mcp` olarak ayarlanır ve sunucu isteğe bağlıdır. Aracı PATH dışında kurduysan projedeki `.codex/config.toml` içinde `command` alanına gerçek mutlak yolu yaz. Araç kurulu olduğu hâlde kullanıcı kapsamında kayıt yoksa aşağıdaki komutla ekleyebilirsin. [Codex MCP](https://developers.openai.com/codex/mcp)

~~~powershell
$cbmExe = (Get-Command codebase-memory-mcp -CommandType Application | Select-Object -First 1).Source
codex mcp add codebase-memory-mcp -- $cbmExe
codex mcp list
~~~

Yalnız onaylı ürün checkout’u için `index_repository` çalıştır. MCP’nin erişim sınırını native komut sandbox’ından ayrı değerlendir.

</details>

### 7. Factory’yi Codex’e ekle

1. Codex masaüstünde yeni yerel proje olarak **Factory kökünü** aç. Örnek Windows profilinde `:root = "read"` ile disk okuması açık, hassas yollar `deny` listesinde. Bu seçimi makine sahibiyle değerlendir, ardından uyarladığın projeyi güvenilir olarak aç. Rol dosyaları ve üç Factory skill’i klonla birlikte gelir.
2. Yeni bir Factory sohbetinde `$factory durum` yaz. Kendi Factory repo adını ve kayıtlı ürünleri görmelisin. `$` skill seçicisinde `factory` ve kurduğun skill’leri kontrol et.
3. İlk ürün için `$factory urun ürününün repo kaydını ve test komutlarını salt okunur incele. CTO 2 için gerekenleri raporla.` yaz. Ürünü ayrı bir Codex sohbetinde kullanmak istiyorsan ürün klasörünü de proje olarak aç. O sohbetten Factory’ye başvururken gerçek Factory kökünü `FACTORY_ROOT` olarak açıkça ver. Portföye ürün kaydetmek için `projects.json` kullanılır.

### 8. Yönetilen yazımdan önce GitHub ve Windows kabulünü tamamla

Yeni terminal açtıysan `$factoryRepo` ve `$productId` değerlerini yeniden gir. Aşağıdaki komutlar kişisel Factory reposunda eksik etiketleri oluşturur. Her ek ürün için ilgili `factory:product:<id>` etiketini ekle.

~~~powershell
$stages = 'intake','research','needs-investment','design','needs-design','ready','building','verifying','reviewing','needs-release','measuring','done','blocked','parked','stopped'
$labels = @('needs-triage','needs-info','ready-for-agent','ready-for-human','wontfix','factory:managed','factory:pilot',"factory:product:$productId",'factory:priority:0','factory:priority:1','factory:priority:2','cto:1','cto:2','cto:3')
$labels += $stages | ForEach-Object { "factory:stage:$_" }
$existing = @(gh label list --repo $factoryRepo --limit 1000 --json name --jq '.[].name')
if ($LASTEXITCODE -ne 0) { throw 'GitHub label list failed' }
foreach ($label in $labels) {
    if ($label -notin $existing) {
        gh label create $label --repo $factoryRepo --color 1D76DB
        if ($LASTEXITCODE -ne 0) { throw "Label creation failed for $label" }
    }
}
gh issue list --repo $factoryRepo --state open
~~~

Factory ve ürün depolarında varsayılan dal korumasını doğrula. GitHub planın özel depoda gereken korumayı sunmuyorsa yönetilen yazım bekler. Windows sandbox kurulum istemi çıkarsa Codex’in resmî akışını kullan ve `codex doctor --summary` sonucunu kontrol et. Native izin probundan önce `Get-Command codex.exe -CommandType Application` ile PATH’te gerçek Codex yürütülebilir dosyasının bulunduğunu doğrula. Terminal yüklemesi yalnız `codex.cmd` ürettiyse native prob için resmî Windows yürütülebilir dosyasının klasörünü PATH’e ekle ve yeni bir terminal aç.

Kişisel terminaldeki `gh` oturumu ve Codex’teki GitHub bağlayıcısının yetkisi ayrı doğrulanır. Mevcut Factory profili uygulama erişimini varsayılan olarak kapatır. Yönetilen iş için bağlayıcının gerçek araç adlarını ve yalnız izinli depodaki okuma/yazma davranışını doğrula. Gerçek Issue erişimi, görev sahipliği, ayrı QA/implementer izinleri veya CTO 2 bağı eksikse yönetilen yazım bekler. [Native kabul](../../verification/acceptance.md) · [GitHub dal koruması](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

GitHub Projects panosu kullanacaksan URL’yi `factory.projectUrl` alanına yaz. Pano, Factory Issues kayıtlarını gösterir.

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

Windows native probu, Node’un gerçek yürütülebilir dosya yolunu Codex sandbox’a tek argüman olarak iletir. Fabrika ve fixture yolundaki Türkçe harfler korunur. RTK kullanan bir ekip RTK’yı operatör terminaline ayrıca kurabilir. [Unicode yol regresyonu](../../verification/native-probes.test.mjs) · [RTK kurulumu](https://www.rtk-ai.app/docs/getting-started/installation/)

Büyük çıktılı izinli bir teşhiste koordinatör, alt ajana komutu ve hangi alanları döndüreceğini verir. Alt ajan betiğiyle sonucu yerelde işler, gerçek çıkış kodunu korur ve ham raporun yolunu paylaşır. Yönetilen kabul kontrolü, onaylı argv ile Recorder üzerinden çalışır. RTK ile dondurulmuş eski bir kontrol için direkt komuta geçiş yeni scope onayı gerektirir. [Code Mode](https://www.philschmid.de/code-mode) · [Teslim kanıtı](../../verification/delivery.md)

## Kayıtlı kaynaklar

- `factory-policy.md` işletim kapıları ve mevcut sınırları kaydeder.
- `projects.json` sadece bu checkout'ta henüz doğrulanmamış veya doğrulanmış ürün/repo değerlerini listeler.
- `verification/acceptance.md` tarihli test ve native gözlemleri birbirinden ayırır.
- [ChatGPT izin referansı](https://learn.chatgpt.com/docs/permissions)
- [Subagent ayar referansı](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [Codex config referansı](https://learn.chatgpt.com/docs/config-file/config-reference)
