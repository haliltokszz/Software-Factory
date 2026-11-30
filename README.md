# AI Software Factory

**Birden fazla ürünü tek Codex projesinden yönet.** Factory fikirleri araştırır, onaylı kapsamı test edilebilir bir işe dönüştürür ve yayın kararın için kanıt hazırlar. Yatırım, geliştirme ve yayın kararları sende kalır.

[Hızlı başlangıç](#hızlı-başlangıç) · [İş akışı](#iş-akışı) · [Roller](#roller-ve-test-sahipliği) · [Teslim kanıtı](#teslim-kanıtı) · [Durum](#çalışma-durumu)

## Hızlı başlangıç

**Gerekenler:** Codex, Git, Node.js ve `rtk`. Repoyu klonla, ardından işletim sistemine uygun komutu çalıştır.

**Windows · PowerShell**

```powershell
git clone https://github.com/haliltokszz/Software-Factory.git
cd Software-Factory
.\scripts\setup.ps1
```

**macOS · Linux**

```sh
git clone https://github.com/haliltokszz/Software-Factory.git
cd Software-Factory
sh scripts/setup.sh
```

Kurulum betiği checkout’u, repo dosyalarını ve proje kaydının yapısını kontrol eder. Matt Pocock yapılandırması repoda hazır gelir. Bağımlılık kurulumu ve izin değişiklikleri makine sahibinin denetiminde kalır. PowerShell betik çalıştırmayı engelliyorsa aynı kontrolü doğrudan `node scripts/setup.mjs` ile çalıştırabilirsin. [Makineye uyarlama rehberi](docs/agents/windows-setup.md)

**Repo klasörünü Codex’te aç, yeni bir sohbet başlat ve şunu yaz:**

```text
$factory durum
```

Bu komut kayıtlı projeleri, mevcut kanıtı ve bekleyen kararları gösteren salt okunur bir durum raporu verir. İlk rapor için GitHub Issue gerekmez. Skill listesinde `factory` görünmezse yeni sohbet aç veya [.agents/skills/factory/SKILL.md](.agents/skills/factory/SKILL.md) dosyasını okuyarak durum raporu vermesini iste.

> [!IMPORTANT]
> Farklı bir makinede yönetilen iş başlatmadan önce [proje kaydını](projects.json) ve [Codex izin profillerini](.codex/config.toml) gerçek checkout yollarına göre doğrula. Kurulum betiğinin başarısı repo hazırlığını gösterir. Yönetilen yazım ve ürün yayını için ayrı kabul gerekir.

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

## Teslim kanıtı

```mermaid
flowchart TD
    record["Recorder · Komut sonucu ve ham çıktı"] --> check{"Son zorunlu kayıt kapsama ve adaya uyuyor mu?"}
    frozen["Onaylı kontrol ve güncel aday SHA"] --> check
    check -->|Başarılı ve eşleşiyor| review["Bağımsız incelemeye hazır"]
    check -->|Eksik, kirli veya başarısız| stop["Teslim bekler"]
```

Doğrulayıcı onaylı komutu, çalışma dizinini, aday SHA’sını ve çıktı özetini kontrol eder. Koordinatör güncel checkout’u ve deneme listesinin tamlığını doğrular. Zorunlu CI veya manuel kanıt varsa ilgili sağlayıcı sonucu ya da gerçek gözlem ayrıca kayda girer. [Teslim doğrulaması](verification/delivery.md)

Yerel sözleşme, recorder ve teslim testlerini tek komutla çalıştır:

```sh
node scripts/setup.mjs --verify
```

Native probe testleri ayrı yürütülür. [Probe sonuçları ve ortam sınırları](verification/acceptance.md)

## Çalışma durumu

| Bugün kullanılabilir | Canlı kullanım için doğrulama bekleyen |
| --- | --- |
| `$factory durum`, ilk değerlendirme, kapsam taslağı, yerel test ve teslim doğrulaması | Gerçek rol seçimi, QA ve ürün yazım izinlerinin ayrımı, görev sahipliği, Issue/PR yazımı ve zamanlanmış otomasyon |

İlk gözetimli pilot adayı ChronoPlan landing’in mevcut Markdown davranışı. Kapsam, gerekli ürün kanıtı ve canlı kabul koşulları pilot hazırlığında kayıtlı. [Pilot hazırlığı](docs/agents/pilot.md) · [Kabul kaydı](verification/acceptance.md) · [Heartbeat taslağı](automation/heartbeat.md)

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
