# AI Software Factory

**AI ile birden fazla ürün geliştirirken işin nerede kaldığını ve neyin gerçekten doğrulandığını tek yerden gör.** Factory, Codex üzerinde çalışan bir ürün geliştirme düzeni. Bir fikri araştırır, onayladığın değişikliği kabul kriterlerine bağlar ve yayın kararın için testli bir PR walkthrough’u hazırlar. Sen yatırım, geliştirme kapsamı ve yayın kararlarını verirsin.

[Neden Factory?](#neden-factory) · [Hızlı başlangıç](#hızlı-başlangıç) · [Windows rehberi](docs/agents/windows-setup.md#sıfırdan-kişisel-kurulum) · [Skill’ler](#factory-skillleri) · [İş akışı](#iş-akışı) · [Code Mode ve araçlar](#code-mode-ve-opsiyonel-araçlar) · [Teslim kanıtı](#teslim-kanıtı)

## Neden Factory?

|  | Sohbet merkezli vibe coding | AI Software Factory |
| --- | --- | --- |
| **Ne geliştireceğiz?** | Niyet ve kapsam ağırlıkla sohbet geçmişindedir. | Araştırma, onaylı kapsam ve EARS kabul kriterleri aynı GitHub Issue’ya bağlanır. |
| **Davranışı kim doğrular?** | Aynı ajan özelliği ve testlerini birlikte yazabilir. | QA testi önce yazar. Implementer dondurulan test yüzeyini koruyarak davranışı uygular. Reviewer ayrı bağlamda inceler. |
| **Yarın nereden devam ederiz?** | Bağlamı, kararları ve son denemeyi tekrar toplamak gerekebilir. | Issue checkpoint’i son adımı, aday SHA’sını, deneme sonucunu ve varsa engeli taşır. |
| **Neyi yayınlıyoruz?** | Son sohbet özeti ve geniş bir diff üzerinden karar verilir. | PR walkthrough’u kabul kriterini gerçek diff satırına ve aynı adayda çalışan teste bağlar. |

**En çok işe yaradığı durum:** Birden fazla ürünün varsa, fikirleri kod yazmadan önce sınamak ve incelemede her değişikliğin nedenini tekrar keşfetmemek istiyorsan. Factory kabul ölçütlerini ve karar noktalarını görünür kılar. Talep veya ödeme isteği için kanıtı gerçek kullanıcı davranışı sağlar.

## Hızlı başlangıç

**Kendi Factory’ni kuracaksan** Windows rehberindeki sırayla ilerle. Rehber araç kurulumunu, kendi GitHub deponu oluşturmayı, mevcut ürün checkout’larını kaydetmeyi ve Codex’te ilk denemeyi içerir. Aşağıdaki hızlı başlangıç kaynak kopyada yerel kontrolleri çalıştırır. [Windows sıfırdan kurulum](docs/agents/windows-setup.md#sıfırdan-kişisel-kurulum)

Codex masaüstü uygulamasını kur ve kendi hesabınla oturum aç. Yerel doğrulama için Git ve Node.js 24 LTS veya üstü yeterli. Kendi GitHub deponu oluşturmak için `gh` kullan. RTK, Context Mode ve kod grafiği araçları isteğe bağlı. [Codex](https://openai.com/codex/) · [Git](https://git-scm.com/install/) · [Node.js](https://nodejs.org/en/download) · [GitHub CLI](https://cli.github.com/)

**Windows · PowerShell**

```powershell
git clone https://github.com/haliltokszz/Software-Factory.git
cd Software-Factory
.\scripts\setup.ps1 --verify
```

**macOS · Linux**

```sh
git clone https://github.com/haliltokszz/Software-Factory.git
cd Software-Factory
sh scripts/setup.sh --verify
```

Betik repo dosyalarını ve proje kaydını kontrol eder, ardından yerel testleri çalıştırır. Matt Pocock’un Issue, triage ve domain ayarları repoda hazır gelir. PowerShell betik çalıştırmayı engelliyorsa aynı kontrol için `node scripts/setup.mjs --verify` komutunu kullan. [Makineye uyarlama rehberi](docs/agents/windows-setup.md)

**Repo klasörünü Codex’te aç, yeni bir sohbet başlat ve şunu yaz:**

```text
$factory durum
```

Bu komut kayıtlı projeleri, mevcut kanıtı ve bekleyen kararları gösteren salt okunur bir durum raporu verir. İlk rapor için GitHub Issue gerekmez. Skill listesinde `factory` görünmezse yeni sohbet aç veya [.agents/skills/factory/SKILL.md](.agents/skills/factory/SKILL.md) dosyasını okuyarak durum raporu vermesini iste.

| Kendi Factory kurulumun | Beklenen sonuç |
| --- | --- |
| **1. Araçları kur ve kaynak depoyu klonla** | Codex, Git, Node ve `gh` hazır. `upstream` kaynak depoya işaret eder. |
| **2. Kendi ürünlerini kaydet** | Her checkout `projects.json` içinde gerçek GitHub reposu ve yolu ile eşleşir. |
| **3. Kendi GitHub deponu bağla** | `origin` kişisel Factory deposuna gider. İşler bu deponun Issues alanında tutulur. |
| **4. Codex’ten ilk denemeyi yap** | `$factory durum` kendi portföyünü ve varsa canlı yürütme engellerini gösterir. |

Her adımın PowerShell komutları ve örnek ürün kaydı Windows rehberinde. [Sıfırdan Windows kurulumu](docs/agents/windows-setup.md#sıfırdan-kişisel-kurulum)

- `$factory-agent-delegation` bir iş rolü için Codex, Antigravity veya Claude Code rotası önerir. [Yönlendirme skill’i](.agents/skills/factory-agent-delegation/SKILL.md)
- `$factory-shared-skills` bir skill’in hangi istemcide keşfedildiğini ve hangi araç veya hook’a ihtiyaç duyduğunu kontrol etmek için plan hazırlar. [Ortak skill rehberi](.agents/skills/factory-shared-skills/SKILL.md)

İki komut da operatör için plan üretir. İlk Antigravity pilotunun kapsamı ve CLI doğrulama adımları sağlayıcı planında yer alır. [Sağlayıcı planı](docs/research/2026-12-10-factory-provider-routing.md)

> [!IMPORTANT]
> Farklı bir makinede yönetilen iş başlatmadan önce [proje kaydını](projects.json) ve [Codex izin profillerini](.codex/config.toml) kendi checkout yollarına göre uyarlayıp doğrula. Ayrı bir Factory kullanacaksan kendi GitHub deponu hem proje kaydında hem de [Issue takip ayarlarında](docs/agents/issue-tracker.md) tanımla. Yerel testler repo kurulumunu doğrular. Yönetilen yazım ve ürün yayını için [çalışma zamanı kabulü](verification/acceptance.md) gerekir.

## Factory skill’leri

| Skill veya araç | Gerekli olduğu adım |
| --- | --- |
| `factory` | Factory’nin temel giriş noktası. Dört rol ve iki sağlayıcı planlama skill’i repoyla birlikte gelir. [Factory skill’i](.agents/skills/factory/SKILL.md) |
| `diagram-design` ve Python | CTO 2’de onaylanacak HLD, LLD ve contract örneklerinin HTML görseli. [Diagram Design](https://github.com/cathrynlavery/diagram-design) |
| Matt Pocock `retro` ve `writing-for-agents` | `$factory retro` için gerekli. `triage`, `tdd` ve `setup-matt-pocock-skills` ekip akışını destekler. Issue, triage ve domain ayarları repoda hazır. [Matt Pocock skill’leri](https://github.com/mattpocock/skills) |
| Ponytail ve `code-simplification` | Coding Review’da sadeleştirme için kur. Reviewer, hangi skill’leri okuduğunu kaydeder ve repo kontrol listesini uygular. [Review sözleşmesi](docs/agents/review.md) |
| Superpowers | Planlama, TDD ve tamamlanma doğrulaması için önerilir. Factory’nin EARS ve ayrı QA sözleşmesi repo içinde tanımlanır. [Superpowers](https://github.com/obra/superpowers#codex-app) |

Windows PowerShell’de şu komutlarla kullanıcı hesabına gereken skill’leri ekle. Kurulum isteminde kaynakları ve seçilen skill’leri kontrol et. [Skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)

~~~powershell
npx.cmd skills add cathrynlavery/diagram-design --skill diagram-design --agent codex --global
npx.cmd skills add mattpocock/skills --skill setup-matt-pocock-skills retro writing-for-agents triage tdd --agent codex --global
npx.cmd skills add addyosmani/agent-skills --skill code-simplification --agent codex --global
~~~

Superpowers için Codex masaüstünde **Plugins → Coding → Superpowers** yolunu kullan. Coding Review için Ponytail’i aşağıdaki komutlarla ekle. Codex’i yeniden aç, eklenti hook’larını incele ve yeni bir sohbetin skill seçicisinde kurulumları doğrula. [Superpowers kurulumu](https://github.com/obra/superpowers#codex-app) · [Ponytail kurulumu](https://github.com/DietrichGebert/ponytail/blob/main/INSTALL.md#codex)

~~~powershell
codex plugin marketplace add DietrichGebert/ponytail
codex plugin add ponytail@ponytail
~~~

## İş akışı

İlk görüşmede Factory, **yeni fikri araştırmaya**, **mevcut ürün talebini kapsam incelemesine** yönlendirir. CTO kararları ilerleyen adımların sınırını belirler.

```mermaid
flowchart TD
    idea["Yeni fikir"] --> invest["CTO 1 · Araştır ve yatırım kararı ver"]
    product["Mevcut ürün talebi"] --> scope["CTO 2 · Geliştirme kapsamını onayla"]
    invest -->|Devam| scope
    scope --> native{"İzinler ve iş sahipliği doğrulandı mı?"}
    native -->|Evet| work["Uygula ve adayı doğrula"]
    native -->|Eksik kanıt| wait["İş bekler"]
    work --> ship["CTO 3 · Yayın adayını değerlendir"]
    ship -->|İnsan onayı ve yayın| observe["Sonucu ölç"]
```

- **Fikirle başla.** `$factory Eventory için hedef kullanıcıyı, ihtiyacı ve talep kanıtlarını araştır.` Kullanım ve ödeme isteği için gözlem eksikse `UNKNOWN` kaydedilir. [Araştırma şablonu](templates/research.md)
- **Mevcut ürünle başla.** `$factory ChronoPlan için mevcut davranışı incele ve bir geliştirme kapsamı öner.` Yönetilen işe geçiş için Issue, sürümlü kapsam, doğrudan onay ve doğrulama planı gerekir. [İş paketi](templates/work-package.md)

GitHub Issues yönetilen işin kaydıdır. Projects portföy görünümünü sağlar. Portföyde aynı anda bir geliştirme paketi ilerler. İş durduğunda aynı Issue’da aday SHA’sı, son adım ve engel saklanır. [Checkpoint](templates/checkpoint.md) · [İşletim kuralları](factory-policy.md)

## Roller ve test sahipliği

![Planner EARS kriterlerini hazırlar, Test Author RED ve dondurulan testleri teslim eder, Implementer aynı testlerle GREEN sağlar, Reviewer Spec ve Coding kararlarını verir.](docs/diagrams/factory-role-handoffs.svg)

**Test yüzeyi Test Author’a ait.** Yeni davranış için RED, korunacak davranış için başlangıç kanıtı kaydedilir. Implementer ürün kurallarını okuyup kaydeder ve aynı testleri ürün koduyla geçirir. Reviewer, Spec ve Coding kararlarını aynı aday için verir. Coding incelemesinde Ponytail ve `code-simplification` kullanılır. [Spec ve TDD](docs/agents/spec-and-tdd.md) · [Review sözleşmesi](docs/agents/review.md) · [Diyagram kaynağı](docs/diagrams/factory-role-handoffs.html)

Matt Pocock engineering skill’leri [Issue tracker](docs/agents/issue-tracker.md), [triage etiketleri](docs/agents/triage-labels.md) ve [domain kurallarını](docs/agents/domain.md) kullanır. `ready-for-agent` etiketi brief’in hazır olduğunu belirtir. Yürütme yetkisi CTO 2 ve native kontrollerle belirlenir.

## Code Mode ve opsiyonel araçlar

**Tek bir kurulumla başlayabilirsin.** Factory’nin yerel komutları doğrudan çalışır. Büyük bir çıktı gerektiğinde Code Mode yaklaşımında alt ajan, onaylı komutları çağıran küçük bir betikle yalnız gerekli sonucu çıkarır. Böylece koordinatöre tüm log yerine çıkış kodu, test sayıları, ilk hata ve ham kanıtın yolu gelir. Bu yaklaşım mevcut izin ve komut kapsamı içinde işler. [Code Mode](https://www.philschmid.de/code-mode)

```mermaid
flowchart LR
    request["Koordinatör: Test sonucu ve ilk hata"] --> agent["Alt ajan: Yerel betik"]
    agent --> command["Onaylı komut"]
    command --> raw["Ham log ve gerçek çıkış kodu"]
    raw --> summary["Kısa sonuç ve kanıt yolu"]
    raw --> gate["Teslim doğrulaması"]
```

| İhtiyaç | İsteğe bağlı araç | Araç yoksa |
| --- | --- | --- |
| Sık terminal çıktısını kısaltmak | RTK komut çıktısını filtreler. [RTK](https://github.com/rtk-ai/rtk) | Doğrudan komut ve gerektiğinde Code Mode ile seçilmiş alanlar. |
| Büyük çıktıları sohbet bağlamı dışında tutmak ve sonra aramak | Context Mode, yerel işleme ve sorgulanabilir bağlam sağlar. [Context Mode](https://github.com/mksglu/context-mode) | Ham sonucu yerel dosyada sakla. Alt ajan gerektiğinde belirli bölümleri okur. |
| Caller’ları ve bağımlılıkları daha hızlı bulmak | Codebase Memory veya Graphify kod ve ilişki grafiği sağlar. [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp) · [Graphify](https://github.com/Graphify-Labs/graphify) | Git ve ilgili kaynak/test dosyalarıyla keşfet. Varsa `rg` ile aramayı daralt. Grafikten gelen bulguları da güncel kaynakta doğrula. |

Code Mode, aynı komutun sonucunu daha dar biçimde iletebilir. Kalıcı indeks, geçmiş bağlam araması ve genel terminal filtresi her aracın kendi yeteneği. Betik ve alt ajan için harcanan tokenlar da toplam maliyete girer. Araç seçimi işin ihtiyaçlarına göre yapılır.

## Teslim kanıtı

```mermaid
flowchart TD
    record["Recorder · Komut sonucu ve ham çıktı"] --> check{"Son zorunlu kayıt kapsama ve adaya uyuyor mu?"}
    frozen["Onaylı kontrol ve güncel aday SHA"] --> check
    check -->|Başarılı ve eşleşiyor| review["Bağımsız incelemeye hazır"]
    check -->|Eksik, kirli veya başarısız| stop["Teslim bekler"]
```

Doğrulayıcı onaylı komutu, çalışma dizinini, aday SHA’sını ve çıktı özetini kontrol eder. Koordinatör güncel checkout’u ve deneme listesinin tamlığını doğrular. Zorunlu CI veya manuel kanıt varsa ilgili sağlayıcı sonucu ya da gerçek gözlem ayrıca kayda girer. [Teslim doğrulaması](verification/delivery.md)

**Walkthrough örneği.** Bir odak seansının üst sınırı 120 dakika olduğunda reviewer, tek satırda kriteri, kararı veren kodu ve aynı adayda çalışan QA testini izler.

| EARS kriteri | PR’da açılacak yer | Test sonucu |
| --- | --- | --- |
| Süre 120 dakikayı aşarsa sistem 120 dakika döndürür. | Süreyi sınırlayan gerçek ekleme satırı | Aynı test ilk adayda `150 !== 120` ile RED. Düzeltme adayında GREEN ve sonuç o adayın SHA’sına bağlı. |

Yerel sözleşme, recorder ve teslim testlerini tek komutla çalıştır:

```sh
node scripts/setup.mjs --verify
```

Native probe testleri ayrı yürütülür. [Probe sonuçları ve ortam sınırları](verification/acceptance.md)

## Çalışma durumu

| Bugün kullanılabilir | Canlı kullanım için doğrulama bekleyen |
| --- | --- |
| `$factory durum`, ilk değerlendirme, kapsam taslağı, yerel test ve teslim doğrulaması | Gerçek rol seçimi, QA ve ürün yazım izinlerinin ayrımı, görev sahipliği, Issue/PR yazımı ve zamanlanmış otomasyon |

İlk gözetimli pilot adayı ChronoPlan landing’in `Accept` kalite değerlerini işlemesi. Tekrar üretim ve canlı kabul koşulları kayda alındı. [Pilot hazırlığı](docs/agents/pilot.md) · [Kabul kaydı](verification/acceptance.md) · [Heartbeat taslağı](automation/heartbeat.md)

<details>
<summary>Dosya ve rapor rehberi</summary>

| Kaynak | İçerik |
| --- | --- |
| [AGENTS.md](AGENTS.md) ve [Factory skill](.agents/skills/factory/SKILL.md) | Codex’in giriş noktası ve çalışma talimatları |
| [Rol tanımları](.codex/agents) | Planner, Test Author, Implementer ve Reviewer |
| [Şablonlar](templates) | Intake, araştırma, iş paketi, checkpoint ve yayın kararı |
| [Spec becerileri](docs/research/2026-11-27-spec-skills.md) ve [ANEW karşılaştırması](docs/research/2026-11-07-factory-review.html) | Akışın tasarım gerekçeleri |

`.agent/`, `.superpowers/`, `work/` ve `verification/runs/` yerel çalışma ve kanıt dosyaları içindir. Günlük kullanım için ana checkout’u aç. `AI-Software-Factory-bootstrap` ilk kuruluma ait ayrı bir worktree’dir.

</details>
