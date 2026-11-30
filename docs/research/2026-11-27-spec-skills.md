# Factory spec becerileri karşılaştırması

27 Kasım 2026. Kapsam, yerel Codex beceri köklerindeki spec yazımı, uygulaması ve doğrudan ilgili planlama/TDD becerileri. Aynı Superpowers becerisinin birden çok cache sürümünde güncel 7.0.1 kopyası esas alındı. Araştırma, Factory'nin iş paketi, policy, roller ve doğrulama sözleşmelerindeki davranışla karşılaştırıldı.

## Alınan ilkeler

| Beceri | Factory'ye katkı | Karar |
| --- | --- | --- |
| `spec-driven-development` | Ölçülebilir kabul, kısıt, açık soru ve birden çok kabiliyet varsa önce kabiliyet ayrımı | Mevcut CTO 2 iş paketine eklendi. |
| `to-spec` | Problem, kararlar, test kararları, kapsam dışı ve işin geri bağlanabileceği tek kaynak | Mevcut iş paketinin değişmez dosya ve SHA256 yapısı kullanıldı. Issue'yu otomatik yayınlamanın ve `ready-for-agent` etiketinin yetki anlamı yok. |
| `implement-spec`, `to-tickets`, `incremental-implementation` | Dikey davranış dilimleri, bağımlılık sırası ve her dilimin kendi doğrulaması | Ayrı onaylı plan ve kabul kimliği eşlemesi. Mevcut bir aktif paket ve tek Issue otoritesi geçerli. |
| `brainstorming`, `planning-and-task-breakdown`, `writing-plans`, `executing-plans` | Belirsizliği önce çözme, inceleme ve ölçülebilir bitiş koşulu | Kapsamdan etkilenmeyen plan ayrıntısı CTO 2 sonrasında yazılır. Scope değişirse yeni onay gerekir. |
| `tdd`, iki `test-driven-development` | Kamuya açık davranış sınırı, küçük RED/GREEN ve hata nedeninin kanıtlanması | Planner, test yazarı ve uygulayıcı ayrıldı. Koordinatör gerçek çalışma ve test yüzeyini bağlar. |
| `ask-matt`, `wayfinder`, `grilling`, `interview-me` | Çözülmemiş kararları görünür kılma ve yalnız gerekli soruyu sorma | Açık kararlar spec'te kalır. Karar bloke ediyorsa ilgili adım bekler. |

Factory başlangıçta onaylı spec'i paket sürümü, Issue ve ham SHA256 ile bağlıyordu. Ayrıca iş paketi, onay kapsamını sonraki plandan ayırıyordu. Eksikler EARS biçimi, kararlı kriter ve senaryo izlenebilirliği, ayrı test sahipliği ve gerçek RED, edit öncesi ürün talimatı kanıtı ve aynı adaya bağlı iki review kararıydı. Güncel çalışma biçimi bu maddeleri [spec ve TDD sözleşmesinde](../agents/spec-and-tdd.md) ve [review sözleşmesinde](../agents/review.md) tanımlar.

Yazım sahipliği görev başında kanıtlanmış native erişim gerektirir. Dört agent tanımı, gerçek ürün işinde birbirinden ayrılmış yazım profillerinin kendiliğinden doğrulandığı anlamına gelmez. [Kabul kaydı](../../verification/acceptance.md).
