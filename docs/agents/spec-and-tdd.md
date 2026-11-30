# Factory spec ve TDD sözleşmesi

Mevcut geliştirme iş paketini tek spec olarak kullan. Planner, CTO 2 öncesinde ürün kanıtlarını okur, davranışı yazar ve paketi dondurmak üzere koordinatöre verir. İşi bağımsız değerlendirilebilir kabiliyetlere yalnız gerçekten birden çok kabiliyet varsa böl. Problem, kapsam dışı, açık kararlar, gözlenen mevcut davranış ve ilgili hata/UX durumlarını kaydet. Bloke eden bir soruyu tahminle kapatma.

## EARS kabul kriterleri

Her `AC-01` gibi kararlı kimlik için bir gözlenebilir tepki, koşulu ve doğrulama sinyalini yaz. Aynı davranışın plan ve raporlarındaki referanslarda bu kimliği kullan. Bir kriter birden fazla senaryo gerektiriyorsa bunları `AC-01/S01` gibi alt kimliklerle bağla. Uygulama ayrıntısını sadece mevcut bir sözleşme veya onaylı kısıt gerektiriyorsa belirt.

| Koşul | EARS biçimi |
| --- | --- |
| Her zaman | `The <system> shall <observable response>.` |
| Olay | `When <trigger>, the <system> shall <observable response>.` |
| Durum | `While <state>, the <system> shall <observable response>.` |
| İstenmeyen koşul | `If <unwanted condition>, then the <system> shall <observable response>.` |
| İsteğe bağlı yetenek | `Where <feature is present>, the <system> shall <observable response>.` |
| Birleşik koşul | `While <state>, when <trigger>, the <system> shall <observable response>.` |

- `AC-01` — `If a booking overlaps a confirmed booking, then the booking service shall reject the request with a conflict.`
- `AC-02` — `When the booking service rejects an overlapping request, the confirmed booking shall remain unchanged.`

Çakışma hatası ve mevcut kaydın korunması ayrı gözlemlenebilir. Eşik, hata kodu veya veri değeri gibi sözleşmenin bildirdiği ayrıntıları spec'te açıkça yaz.

## Sıralı devir

1. **Spec yazarı (`factory-planner`).** Kabul kimliklerini, plan/check referanslarını, uygulanabilir ürün belgelerini ve sahipliğe göre yazım yollarını belirtir. Otomasyona uygun kriter için ürünün mevcut kamuya açık yüzeyini veya onaylı hedef sözleşmesini kullan. Uygulanabilir manuel gözlemde adımları, beklenen sonucu ve nedeni belirt. Koordinatör onaylı spec byte'larını, iş kimliğini ve aday repo yüzeyini bağlar. Kapsam ya da davranış değişirse yeni paket sürümü ve CTO 2 gerekir.
2. **Test yazarı (`factory-test-author`).** Ayrı oturumda test, fixture, snapshot ve test config değişikliklerini yapar. Her kapsanan kabul ve senaryo kimliğini gerçek test kimliği ve çalıştırma kaydına bağlar. Yeni/değişen davranış için kontrolün hedeflenen nedenle RED olduğunu gösterir. Mevcut davranış için gözlenen baseline'ı kaydeder. Kurulum, yanlış test seçimi ve ortam hatası tek başına RED sayılmaz. Kullanılan framework beklenen failure türünü görünür kılmalıdır. Derlenmeyen yeni arayüz varsa RED planı kırık kurulumu davranış kanıtından ayırmalı ve davranış çalıştırması mümkün olduğunda test yazarı tekrar doğrulamalı.
3. **Koordinatör.** QA ve ürün yazım yollarını iş paketi ve gerçek native bağlarla karşılaştırır. Test kodu ve sonucu etkileyen fixture, snapshot, test config, keşif kuralları ve test komutunu tanımlar. Üyelik ve içerik için repo id başına sıralı repo-göreli yol ve SHA256 kaydı tutar. Silme, ekleme, yeniden adlandırma, case alias ve canonical root dışına çıkış işin ilerlemesini engeller. Her aşama ve resume'da aynı bütün yüzey yeniden ölçülür. Uygulama klasöründeki bir dosya test keşfini ya da beklentiyi etkiliyorsa onu test yüzeyine dahil et. Bir dosyada iki sahipliğe izin verme. QA'nın test koşucusu için gerekli üretilen çıktılar varsa candidate diff'i dışındaki açık geçici yazım kapsamına bağla.
4. **Uygulayıcı (`factory-implementer`).** İlk editten önce uygulanabilir `AGENTS.md`, `CLAUDE.md`, `PRD.md`, `agents/rules/**`, `coding-standards.md` ve ilgili iç içe talimatları keşfeder ve okur. Aday repo/canonical root, repo-göreli yol ve her dosyanın ham SHA256'sını kaydeder. Var olmayan isteğe bağlı dosya için kontrol edilen yerde `absent` kaydeder. Onay için zorunlu kaynak erişilemiyorsa, talimatlar çelişiyorsa veya digest değişirse koordinatöre döner. Sadece onaylı ürün kodu ve test davranışını değiştirmeyen ürün yollarını yazar. Testleri, fixture'ları, snapshot'ları, test keşfi/config'i, spec'i veya repo kurallarını değiştiremez. Başarısız ya da hatalı testi test yazarına geri gönderir.
5. **Koordinatör ve Reviewer.** Aynı donmuş test yüzeyi ile son adayda tam GREEN veya onaylı manuel gözlem gerekir. Hedef testin gerçekten çalıştığını test koşucusunun çıktısı veya raporundan kontrol et. Sıfır test, hedefin skip olması veya kurulum hatası geçiş değildir. Dosya üyeliği, kaynak digest'i, spec, test veya aday değişirse etkilenen kanıt ve kararları yenile. Review aynı aday üzerinde Spec ve Coding kararları verir. [Review sözleşmesi](review.md).

Bir düzeltme test sahibiyle başlar ve güncel RED/baseline ile yeni test yüzeyini bağlar. Ürün düzeltmesi uygulayıcıya döner. Aynı Issue ve kalıcı deneme bütçesi kullanılır. Test sahibinin değişmesi, test beklentisinin değişmesine izin vermez. Onaylı davranış değişiyorsa CTO 2 tekrarlanır.

Bu devir bir yazım yetkisi sağlamaz. Her rol önce salt okunur başlar. Yönetilen yazı için dosya ailesine ilişkin gerçek native erişim, aktör bağlama, WIP ve onay kontrollerini kanıtla. Test ve ürün yüzeylerini ayıran koruma kanıtlanamıyorsa yönetilen yazım bekler.

EARS kaynağı — [Mavin vd., Easy Approach to Requirements Syntax](https://doi.org/10.1109/RE.2009.9).
