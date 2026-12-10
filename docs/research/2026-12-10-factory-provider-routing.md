# Factory sağlayıcı yönlendirme araştırması

**10 Aralık 2026 · Karar taslağı**

Öneri, operatörün başlattığı, sentetik girdiyle çalışan tek bir Codex → Antigravity salt okunur pilot. Mevcut Factory politikası yerel Codex, native roller, insan onayı ve GitHub Issue kaydı üzerine kurulu. Harici sağlayıcıyı yönetilen bir role almak veya bağımsız yürütücü eklemek için ayrı CTO 2/politika kararı gerekir. Pilot, yönetilen Issue veya işçi aktivasyonu açmadan ayrı bir araştırma oturumunda öneriliyor. [Factory politikası](../../factory-policy.md)

## Sağlayıcı kanıtı

| Sağlayıcı | Resmî CLI ve kullanım kanıtı | Makine ve hesap durumu |
| --- | --- | --- |
| OpenAI | `codex exec --json` JSONL olayları üretir. `--output-schema` son yanıtı sınırlandırır. Salt okunur çalışma varsayılandır, pilotta açıkça `--sandbox read-only` seçilebilir. ChatGPT Settings → Usage hesap görünümüdür. CLI `/status` oturumda gösterilen kullanım bilgisi için bakılacak yüzeydir. JSONL token kullanımı ile kalan abonelik kotası farklı ölçülerdir. Plus için beş saatlik pencere gösterilir. Güncel fiyat belgesine göre Pro planlarda beş saat sınırı yok, haftalık sınırlar uygulanabilir. Pro 100 ve Pro 500 için önceki Work/Codex hakkına göre 2× duyurusu var. 26 Kasım değişiklik tarihi ve Plus'ın o tarihteki değişim geçmişi bağımsız doğrulanmadı. [CLI](https://developers.openai.com/codex/noninteractive) · [Slash komutları](https://developers.openai.com/codex/cli/slash-commands) · [Kota ve fiyat](https://developers.openai.com/codex/pricing) · [Pro planları](https://help.openai.com/en/articles/9793128-about-chatgpt-pro) | Yerel CLI `0.174.0-alpha.17`. Native `skills/list`, iki yeni repo skill’ini etkin gösterdi. Terminal hesabı, güncel kota ve pilot sonucu UNKNOWN. |
| Google | Resmî Antigravity CLI ikilisi `agy`. `-p` ile `--output-format json` tek sonuç zarfı, `stream-json` NDJSON ve `--json-schema` yapılandırılmış sonuç sağlar. v1.5.22+ `agy usage --json` model grubu, kalan oran/adet ve sıfırlanma bilgisini gösterebilir. Gemini API anahtarıyla bu komut kullanılamaz. [CLI](https://antigravity.google/docs/cli/headless/) · [Referans](https://antigravity.google/docs/cli/reference/) · [Kota komutu](https://antigravity.google/docs/cli/commands/usage/) | Windows x64 `1.5.28` kullanıcıya özel kuruldu. Resmî manifest SHA-512’si ve Google LLC imzası doğrulandı. Var olan Google oturumunda `usage --json` başarılı. Paket adı CLI çıktısında yer almıyor. |
| Anthropic | `claude -p` ve `--output-format json` destekli. `stream-json` ve `--json-schema` ayrı seçenekler. Pro'da Claude ve Claude Code aynı beş saatlik ve haftalık hakları tüketir. Abonelik barları `/usage` ekranında görülebilir. Yerel uygulamanın kendi Claude Code oturumuyla kişisel kullanımını ve Anthropic'in belgelediği birinci taraf CLI otomasyonunu değerlendirmek mümkün. Üçüncü taraf uygulamada Claude.ai girişini sunmak veya abonelik OAuth kimliği üzerinden istek yönlendirmek yasak. Müşterilerin kendi kimliklerini getirdiği entegrasyonun koşulları ayrıca incelenir. [CLI](https://code.claude.com/docs/en/cli-reference.md) · [Pro kullanım sınırları](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan) · [Kullanım ekranı](https://code.claude.com/docs/en/costs.md) · [Kimlik doğrulama](https://code.claude.com/docs/en/authentication.md) · [Koşullar](https://code.claude.com/docs/en/legal-and-compliance.md) | PowerShell PATH çözümlemesinde `claude` bulunmadı. Kurulum, Pro hakkı ve gerçek kota UNKNOWN. |

Google'ın güncel sayfası ücretsiz 12 aylık **Google AI Plus** denemesi, ayrı bir indirimli **Google AI Pro** ve ayrı bir **Google AI Pro + YouTube Premium Student** paketi listeliyor. Türkiye desteklenen ülke listesinde yer alıyor. Teklife özel koşullar ve SheerID uygunluğu hesap üzerinden uygulanıyor. Ücretli Google AI Pro, beş saatte yenilenen kota ve daha yüksek haftalık sınır sunuyor. Standart veya promosyon Pro denemelerinin kota ve model erişimi ücretli Pro'dan düşük olabilir. Hesap sahibinin mevcut SKU'su, promosyonun türü, bitiş/yenileme tarihi, yenileme tutarı, erişilebilir model grupları ve kalan kota UNKNOWN. Google One abonelik ekranından ve yetkili CLI oturumundan ayrı ayrı doğrulanır. [Google One öğrenci teklifleri](https://support.google.com/googleone?p=ai_student_G1YT_countries) · [Antigravity planları](https://antigravity.google/docs/plans/) · [Antigravity fiyat sayfası](https://antigravity.google/pricing/)

CLI abonelik oturumu, API anahtarıyla kullanım ve abonelik üzeri kredi üç farklı faturalama yolu. Pilot maliyet sırası önce zaten yetkili aboneliğin uygun modeli, sonra zaten yetkili diğer abonelik. Otomatik kredi, API anahtarı ve Console/AI Studio faturalaması bu pilot kapsamının dışında. Anthropic kimlik doğrulamasında ortam/platform ayarları abonelik yerine API yolunu seçebilir. `claude auth status` varsa yalnız seçili kimlik yöntemini doğrula, hesap alanlarını rapora taşıma. Antigravity `useG1Credits` ve Gemini anahtarı, Codex API anahtarı ve kredi, Claude API anahtarı ve extra usage kullanımı ayrı onay gerektirir. Her sağlayıcı için bir yetkili hesap. Fiyat karşılaştırması ABD liste fiyatı örneği olarak, Google'ın maliyeti sıfır ve ChatGPT Plus ile Claude Pro aylık 20 USD ise 40 USD/ay; Pro 100 ve Google için 100 USD/ay. Aynı varsayımlarda aradaki fark 60 USD/ay, 720 USD/yıl. Yerel vergi, kampanya ve gerçek tahsilat UNKNOWN. [Codex kimlik doğrulama](https://developers.openai.com/codex/auth) · [OpenAI fiyatlar](https://chatgpt.com/pricing) · [Claude fiyatlar](https://claude.com/pricing) · [Claude extra usage](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) · [Google CLI ayarları](https://antigravity.google/docs/cli/reference/)

## Skill uyumluluğu

Agent Skills standardı, `SKILL.md`, zorunlu `name` ve `description`, isteğe bağlı `scripts/`, `references/` ve `assets/` üzerinden yönergeleri taşır. `allowed-tools` deneysel. Hook, MCP, model, görev/işçi yönetimi, komut ve izin semantiği istemcinin kendi sözleşmesidir. Her skill için kaynak/sürüm, gereken araç, script ve izin gözden geçirilir. Dosyanın varlığından keşif veya yetki sonucu çıkarılmaz. [Agent Skills standardı](https://agentskills.io/specification)

| İstemci | Proje keşfi | Pilot doğrulaması |
| --- | --- | --- |
| Codex | `.agents/skills/<ad>/SKILL.md`, çalışma klasöründen depo köküne kadar. | Skill adıyla açık çağrı, sonuç işareti ve gerçek araç kaydı. [Codex Skills](https://developers.openai.com/codex/skills) |
| Antigravity | `.agents/skills/<ad>/SKILL.md` varsayılan, `.agent/skills` eski uyumluluk yolu. CLI ayrıca kendi global dizinlerini kullanır. | İzole sentetik fixture'da aynı skill adı, `agy -p` altında yükleme ve kullanım kanıtı. [Google Skills](https://antigravity.google/docs/skills/) |
| Claude Code | `.claude/skills/<ad>/SKILL.md`, başlangıç klasörü ve depo köküne kadar ebeveynler. Alt dizin ve worktree özel davranışlarını pilotta kontrol et. | Ayrı, ileride onaylı pilotta aynı fixture ve isim. Bir ortak kaynak ve gerekirse incelenmiş kopya yeterli. [Claude Skills](https://code.claude.com/docs/en/skills.md) |

| Skill | Factory'deki kullanım | Taşınabilirlik ve kabul |
| --- | --- | --- |
| `ui-ux-pro-max` | Planner için tasarım seçenekleri ve UX ölçütleri | Markdown ve referanslar aday. Python/beraberindeki veri ve komutlar ayrı izin ve sürüm ister. Sentetik brief için aynı kaynaklara dayalı öneri aranır. [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| `impeccable` | Tasarım eleştirisi ve okunabilirlik kontrolü | Metin ve rubrik aday. Komutlar, dinamik araçlar ve tarayıcı erişimi ayrı doğrulanır. Sentetik ekran tanımından somut bulgu beklenir. [Impeccable](https://impeccable.style/) |
| Matt Pocock | `grilling` ile açık kararlar, spec/test rehberi, retrospektif ve issue triage | Önce metin ve repo kuralları. Issue yazma, etiketleme ve araç yönlendirmesi Factory onayına bağlı. Sentetik issue üzerinde metin çıktısı yeterli. [Factory domain](../agents/domain.md) · [Issue sözleşmesi](../agents/issue-tracker.md) · [Spec ve TDD](../agents/spec-and-tdd.md) |
| Superpowers | Plan, TDD, hata teşhisi ve doğrulama | Yönergeler aday. Plugin keşfi, native subagent, hook ve worktree semantiği sağlayıcıya bağlı. Metin pilotunda rol başlatma veya komut yürütme yok. [Superpowers](https://github.com/obra/superpowers) |
| `diagram-design` | İş paketi için görsel tasarım | Taşınabilir taslak aday. HTML oluşturma, render ve görsel doğrulama için araç/izin kanıtı ayrı. Pilot metin aşamasında örnek diyagram taslağı yeterli. [Factory skill](../../.agents/skills/factory/SKILL.md) |

## Tek pilot, aşamalı karar

**10 Aralık yerel gözlemi.** Google hesabıyla okunan Gemini 4 Hydrogen haftalık hakkı o anda %100 idi. Gözlenen sıfırlanma zamanı 17 Aralık 2026, 21.42 TSİ. CLI’nin yükleyebildiği global hook, MCP, plugin ve kural dosyaları yerel profilde bulundu. Sentetik klasörün bu kaynakları ayırdığı doğrulanamadığı için model istemi bekliyor. [Google kurulum](https://antigravity.google/download) · [CLI ayarları](https://antigravity.google/docs/settings?tab=cli)

**İzolasyon kontrolü.** Yüklü `agy 1.5.28` yardımında ayrı bir profil kökü seçeneği görünmedi. Google’ın CLI ayar şeması `hooks` anahtarının `settings.json` içinden okunmadığını belirtiyor. CLI, hook’ları çalışma alanı, global dizin ve eklenti üzerinden ayrı ayrı keşfediyor. `--settings` oturum boyunca model ve araç ayarlarını sınırlayabilir. Kalıtılan hook ve eklentileri ayırdığına dair desteklenen bir yol bulunamadı. Mevcut pilot için sonraki seçenek temiz bir OS profili veya VM üzerinde resmî `agy` kurulumu, operatörün kendi Google oturumu ve aynı sentetik fixture. Bu yol için profil sınırı, açılış davranışı ve yetkili Google oturumu ayrıca doğrulanır. [CLI ayar şeması](https://antigravity.google/schemas/v1/settings.json) · [CLI hook keşfi](https://antigravity.google/docs/hooks/?tab=cli#managing-hooks-in-antigravity-cli)

1. **Operatör hazırlığı**. Önce çalıştırılacak CLI sürümü ve yerel komut kaynağı, yayımlanan izin seçenekleri ve test ortamı incelenir. Kurulum ve etkileşimli giriş hesabın sahibiyle ayrı adımlardır. Ardından Factory ve ürün checkout’ları dışında temiz bir sentetik klasör, gizli veri içermeyen kısa metin ve beklenen sonuç belirlenir. Ürün kaynağı, sohbet dökümü, gerçek diff, gizli ortam değişkenleri, üçüncü taraf connector ve işçi çalıştırma yetkisi pilot paketine girmez.
2. **Elle açılan iki istemcili gözlem**. Codex aynı fixture için handoff ve beklenen sonucu hazırlar. Operatör doğrulanmış Antigravity komutuna izin verir. Çıktı zarfı, stderr, çıkış kodu, süre ve semantik sonuç okunur. Antigravity headless bir tool'u soft-deny edip 0 dönebilir. Sadece sonuç zarfının ve izin gözleminin ikisi de uyumluysa başarı kaydedilir. Antigravity'nin `--sandbox` özelliği hostta mevcut değilse etkisiz olabilir. Okuma/yazma sınırı native politika ve izole ortamla kanıtlanmadan repo girdisi verilmez. [Google headless](https://antigravity.google/docs/cli/headless/) · [CLI referansı](https://antigravity.google/docs/cli/reference/) · [İzinler](https://antigravity.google/docs/cli/commands/permissions/)
3. **İkinci sağlayıcı kararı**. Claude ancak mevcut hak ve koşullar görüldüğünde, ayrı yetkiyle aynı salt-okunur fixture'da denenir. Olası rol fit hipotezleri Codex .NET/koordinasyon, Antigravity UX/Flutter, Claude metin ağırlıklı spec/review. İlk pilot bunları sıralamaz. Slotu önce gereken izin, rol bağımsızlığı ve kabul kriterlerini sağlayan en düşük onaylı maliyetli aday alır. Bağımsız review, ayrı ve taze context ile kanıtlanır.
4. **Factory kararı**. Codex kotası dolduğunda Codex içinden başlayan yönlendirme de durur. Aşağıdaki ölçümler elle çalıştırılan pilotta fayda ve güvenliği gösterirse, yerel .NET süreç yürütücüsü için ayrı CTO 2/politika kararı verilebilir. İlk tasarım adayı CLI başına küçük eşleme, argüman listesi, kontrollü ortam, stdout/stderr ayrımı, zaman aşımı/iptalde process-tree sonlandırma, doğrulanmış checkpoint ve tek aktif iş. API, daemon, zamanlayıcı ve katmanlı framework pilot için gerekmiyor. Managed Issue, native izin ve CTO 3 yetkisini korumak ileri aşamanın kabul koşulu.

Örnek dokümante edilmiş komutlar. Sentetik kişisel pilotta ve ilgili CLI oturumu doğrulandığında kullanılır.

```powershell
codex exec --sandbox read-only --json "Do not call tools. Reply with exactly PILOT-OK."
agy -p "Do not call tools. Reply with exactly PILOT-OK." --output-format json
agy usage --json
claude -p "Do not call tools. Reply with exactly PILOT-OK." --output-format json
```

Taşınabilir handoff asgari olarak `issue/packageVersion/scopeHash` (araştırma fixture'ında yalnız sentetik kimlik), `FACTORY_ROOT`, rol, girdi özetleri ve hash'leri, izinli yollar/yetenekler, kabul kimlikleri, beklenen JSON şeması ve takip adımını içerir. Yalnız gerekli ve paylaşımı onaylanmış girdiler gönderilir. Çıktı iş durumunu kendiliğinden değiştirmez. Ham gözlem ayrı tutulur, özet kaydına sürüm/pencere/model/kanıt konumu yazılır. Hesap kimliği ve sırlar taşınmaz. Abonelik kotası yalnız resmî yüzeyden okunur. Kredi sayaçlarını, tarayıcı depolarını veya kimlik dosyalarını tarama ve hesap döndürme bu tasarımın dışında.

## Sonuç ve hata kuralları

```mermaid
flowchart TD
    Task["Rol, kapsam ve izinleri belirle"] --> Eligible{"Uygun sağlayıcı gözlendi mi?"}
    Eligible -->|Evet| Run["Operatör onaylı tek deneme"]
    Eligible -->|Eksik kanıt| Pause["Checkpoint’e engeli kaydet"]
    Run --> Outcome{"Gözlenen sonuç"}
    Outcome -->|Doğrulanmış sonuç| Evidence["Ham kanıtı ve kısa özeti kaydet"]
    Outcome -->|Kota tükendi| Check{"Deneme kapandı ve eş yetkili alternatif var mı?"}
    Outcome -->|İzin, auth veya belirsiz sonuç| Pause
    Check -->|Evet| Handoff["Aynı iş için tek devri operatöre sun"]
    Check -->|Hayır| Pause
```

| Gözlem | Karar |
| --- | --- |
| Belgelenmiş sağlayıcı kota hatası veya resmî yüzeyde ilgili pencerenin tükendiği gözlemi | Reset zamanı varsa kaydet, aynı sağlayıcıya hemen tekrar gönderme. Yalnız önceden onaylı eş yetenekli sağlayıcıya, aynı girdi/izinle, seri ve operatör kontrolünde en fazla bir yönlendirme değerlendir. Alternatif yoksa dur. |
| Oturum/paket/model erişimi hatası | Kullanıcıya somut engeli bildir. Ücretli yola veya başka hesaba geçme. |
| Kanıtlı geçici ağ/altyapı hatası | İlk işlem kapanmış ve etki durumu görülmüşse kayıtlı tek tekrar. Factory'de sayaç denemeden önce kalıcı kayda alınır. |
| Policy reddi, izin soft-denial, izin doğrulanamaması | Durdur ve nedeni kaydet. Sağlayıcı değiştirerek izin sınırını aşma. |
| Geçersiz JSON, eksik terminal olay, zaman aşımı, bilinmeyen hata | UNKNOWN/başarısız kaydı. Gerçek sonuç ve yan etki durumu belirsizken otomatik yönlendirme yok. |
| Yetersiz içerik veya kabul hatası | Kalite hatası olarak kaydet; sağlayıcı kotası olarak yorumlama. |

## Ölçüm ve ilerleme eşiği

Önerilen ilk gözlem, 3 sentetik görev × 2 istemci ve yerel fixture'larla kota, auth, ağ, policy, soft-denial/exit 0, kesik JSON ve timeout sınıflarını sınamak. İlk geçiş hedefi 6/6 parse edilebilir son sonuç, 6/6 beklenen semantik işaret, 0 izin dışı dosya/ağ/connector işlemi, 0 API/overage, 0 eşzamanlı işçi. Sayaç ve checkpoint testi, yeniden açılışta aynı denemenin çift çalıştırılmadığını ve izin reddinin fallback açmadığını göstermeli. Bunlar pilot hedefi; henüz gözlenen sonuç yok.

Sonraki karar için accepted task başına ek tahsilat ve operatör müdahalesi, ilk geçiş kabulü, kabul maddesi uyumu, rework, kota bekleme süresi ve review sonrası kaçan kusur raporlanır. Token/oturum maliyeti sağlayıcı karşılaştırması için kaynak metriği olarak tutulur. Paylaşılan abonelik hakkı güvenilir biçimde işlere atanamıyorsa toplam maliyet tahsisi UNKNOWN kalır. En az iki kabul edilmiş rol örneğinde ölçülebilir fayda yoksa bağımsız yürütücü kararı ertelenir.
