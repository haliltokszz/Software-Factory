# ChronoPlan landing için pilot hazırlığı

**Durum: RED adayı hazır. Yönetilen pilot bekliyor.** Ürün davranışı aşağıdaki uzak adaydan alınan gerçek fonksiyonla yerelde tekrar üretildi. Yönetilen Issue, CTO 2 paketi, ürün dalı ve native görev henüz kurulmadı.

## 10 Aralık 2026 · Markdown kalite değeri

Güncel uzak `main` SHA’sı `b301a3c6d70761d0cd60f0aedcc7126b269a58b6`. Yerel `origin/main` hâlâ `7a546684049d5df5eac36e99cbc5e52dd3cd5e73` gösteriyor. Pilot açıldığında uzak SHA’yı yeniden doğrula. Bu gözlem, güncel uzak SHA’ya sabitlenmiş `lib/markdown-request.ts` blob’u `7c25f32803154e177bbcae628f2bf951c20e893f` üzerinden yapıldı. [Karar fonksiyonu](https://github.com/Pixalco/HabitAI-LandingPage/blob/b301a3c6d70761d0cd60f0aedcc7126b269a58b6/lib/markdown-request.ts)

`prefersMarkdown(accept: string)` kalite değerini `Number(...)` ile okuyor. RFC 9110 §12.4.2 yalnız `0` ile `1` arasında tanımlı ondalık sözdizimine izin veriyor. Ürün için önerilen karar, açıkça geçersiz bir ağırlık taşıyan medya girdisini isteğin kalanını koruyarak atlamak. RFC grameri sapmayı gösteriyor. Geçersiz medya girdisinin nasıl ele alınacağı pilotun ürün kararıdır. [RFC 9110 §12.4.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.4.2)

| `Accept` örneği | Pilotun beklediği seçim | Gerçek fonksiyonun seçimi |
| --- | --- | --- |
| `text/markdown;q=1e0, text/html;q=0.8` | HTML | Markdown · RED |
| `text/markdown;q=0.9999, text/html;q=0.8` | HTML | Markdown · RED |
| `text/markdown;q=+1, text/html;q=0.8` | HTML | Markdown · RED |
| `TEXT/MARKDOWN; q=0.900, text/html;q=0.5` | Markdown | Markdown |
| `text/markdown;q=0.8, text/html;q=0.8` | Markdown | Markdown |
| `text/markdown;q=0.5, text/html;q=0.8` | HTML | HTML |

**AC-01** — Bir `Accept` medya girdisinde söz dizimi geçersiz bir `q` değeri bulunursa karar fonksiyonu bu girdiyi atlar ve kalan geçerli girdilerden yanıt biçimini seçer.

**AC-02** — Geçerli `q` değerleri varsa karar fonksiyonu mevcut önceliği uygular. Eşit ve pozitif ağırlıkta açık `text/markdown` tercih edilir. Açık HTML tercihi daha yüksekse HTML seçilir.

Karar sahibi `prefersMarkdown(accept: string)`. `middleware(request: NextRequest)` kamuya açık sayfa GET/HEAD isteklerinde bunu kullanır ve `GET(request: Request)` Markdown üretmeden önce tekrar kontrol eder. Mevcut smoke, geçerli ağırlıkları ve `HEAD` davranışını kapsıyor. Bozuk `q` varyantları için dar Node testi önerilir. Native QA ve ürün yazımı kanıtlandıktan sonra test yolu CTO 2’de dondurulur. Ürün değişikliği için hedef `lib/markdown-request.ts`. Mevcut son aday kontrolü `rtk proxy npm run verify`. Bu çalışmada yalnız karar fonksiyonu yürütüldü. [Middleware](https://github.com/Pixalco/HabitAI-LandingPage/blob/b301a3c6d70761d0cd60f0aedcc7126b269a58b6/middleware.ts) · [Endpoint](https://github.com/Pixalco/HabitAI-LandingPage/blob/b301a3c6d70761d0cd60f0aedcc7126b269a58b6/app/api/markdown/route.ts) · [Mevcut smoke](https://github.com/Pixalco/HabitAI-LandingPage/blob/b301a3c6d70761d0cd60f0aedcc7126b269a58b6/scripts/verify-markdown-negotiation.mjs)

Güncel `deploy.yml`, `main` push’unda VPS yayınını tetikliyor. Pilotun yerel test ve PR adayı feature dalına bağlıdır. Windows sandbox servis durumu, Factory GitHub etiketleri ve dal koruması [kabul kaydında](../../verification/acceptance.md#pilot-ön-kabulü--2026-12-10) yer alır. [Yayın workflow’u](https://github.com/Pixalco/HabitAI-LandingPage/blob/b301a3c6d70761d0cd60f0aedcc7126b269a58b6/.github/workflows/deploy.yml)

## 27 Kasım’daki ilk aday incelemesi

ChronoPlan landing'de mevcut HTML/Markdown `Accept` uzlaşmasının davranış testleri. Ürün bu özelliği `main`e taşımış ve bunun için `scripts/verify-markdown-negotiation.mjs` sağlamış. İlgili saf karar fonksiyonu `lib/markdown-request.ts` içindeki `prefersMarkdown` ve URL sınırı `isMarkdownPage`. Mevcut script sitemap'teki HTML ve Markdown yanıtlarını, içerik başlıklarını, `Vary`, bazı kalite değerleri, `HEAD`, 404 ve özel dosyaları gözlemler.

Bu aday henüz kabul kriteri veya bug iddiası değildir. Gerçek bir ürün davranışı değişikliğine gerekçe bulunamadı. Issue ve CTO 2 onayı açılmadan önce mevcut davranışı koruyan küçük bir test paketi hazırlanıp, hedeflenen eksik kabul senaryosu kullanıcı tarafından seçilmelidir. Mevcut public API, `Vary: Accept`, `HEAD` gövdesi, HTML/Markdown içerikleri ve deploy davranışı korunur. Doğrulanmamış bir pazarlama veya runtime iddiası üretilmez.

## 27 Kasım 2026'da gözlenen kanıt

| Alan | Gözlem |
| --- | --- |
| Registry kaydı | `chronoplan-landing`, `Pixalco/HabitAI-LandingPage`, Next.js 15. Factory registry halen `access: unverified`, `defaultBranch: null`, `verificationCommands: []`, `releaseTrigger: unknown`. |
| Yerel repo | Kayıtlı checkout temizdi. İncelenen feature dalı uzak karşılığıyla eşleşiyordu. |
| Uzak repo | Varsayılan dal `main`. Salt okunur repo erişimi gözlendi. Issue yazımı ve native Codex rolü ayrı doğrulama gerektirir. |
| Main ve release | İncelenen özellik `main` dalına ulaşmıştı ve ilgili yayın çalışması başarılıydı. `main` push'u üretim yayınını tetikler. Pilot bir feature dalında yürütülür. |
| PR/issue görünümü | İnceleme sırasında açık PR görünmedi. Yerel `origin/main` takibi için güncel uzak SHA ayrıca kontrol edilmeli. |
| Kaynak talimatı | Root'ta `AGENTS.md`, `CLAUDE.md`, `PRD.md`, `coding-standards.md` bulunmadı. Git'e kayıtlı nested `AGENTS.md`/`CLAUDE.md`/`PRD.md` ve `agents/rules` girdisi görülmedi. `docs/specs/2026-06-11-landing-page-v2-redesign-design.md` ürün tasarım referansıdır; aday davranış için ayrıca HEAD kaynağı olarak incelenmelidir. |
| Yerel check | `package.json`: `npm run verify` = lint + typecheck + production build. `package-lock.json` ve `node_modules` varlığı görüldü. `scripts/verify-markdown-negotiation.mjs` deployment smoke testidir ve gerekirse `http://localhost:3000` üzerinde istek yapar. Hiçbir ürün command çalıştırılmadı. |
| Test yapısı | Package'da ayrı `test` script'i yok. Üründe mevcut bir otomatik test çatısı olduğu bu incelemede doğrulanmadı. TDD test yolunu ürünün mevcut Node/runtime/test konvansiyonlarına göre CTO 2 öncesinde doğrula; yeni framework bağımlılığı gerekiyorsa ayrıca açık onay iste. |
| GitHub koruması | Branch protection endpoint'i özel depo için GitHub Pro gereksinimiyle 403 döndü. Ruleset/repository policy veya gerçek review zorunluluğu bu okumadan çıkarılamıyor. Bu belirsizlik onay/kabul kapısını düşürmez. |

## Yönetilen pilot önkoşulları

1. Factory'nin GitHub Issue erişimi doğrulansın. Factory reposundaki önceki Issue 403 kaydı güncel bağlantı başarısızlığı değildir. Önceki salt okunur kontrolde Factory Issue listesi boştu; gerçek Issue yazma ve round-trip henüz kanıtlanmadı. Yeni iş kaydının tek otoritesi Issue olmalı.
2. Bu öneri, test kapsamı ve ürünün gözlenen davranışı tek sürümlü CTO 2 paketi içinde donsun. Kabul kimliği, EARS ölçütü, check argv/cwd, test yazarı yolları, ürün kuralları yolları ve implementer ürün yolları ayrı belirtilsin. Issue bağlanmadan kod değişikliği yok.
3. Önce ayrı, isimli feature worktree main'in **güncel GitHub SHA'sından** açılmalı. `main` push'u VPS deploy tetiklediği için tüm pilot ve doğrulama PR üzerinden ilerlemeli. PR merge ve deploy CTO 3'te kullanıcı kararıdır.
4. Uygulanabilir ürün talimatları ve hedefi etkileyen design-system/page kuralları, spec, test yüzeyi ve hash'leri iş başında yeniden incelenmeli. Test yazarı RED/baseline üretir. Implementer yalnız onaylı ürün kodunu düzenler ve test yüzeyini değiştirmez. Ayrı reviewer aynı aday için Spec ve Coding kararları verir.
5. Dört Factory rolünün gerçek Codex seçimini ve test yüzeyi ile ürün koduna ayrı native yazma yetkilerini doğrula. Güncel `codex app-server` kontrolünde Factory skill'i etkin ve üç izin profili yüklü göründü. Çağrı, gerçek rol seçimi ve dosya bazında yazma bağları için kanıt vermedi.

## Komut ve kanıt planı

Issue ve CTO 2 paketi kurulduğunda test yazarı, sadece onaylı test yollarını değiştirerek belirtilen yeni kabul senaryosunu mevcut public `prefersMarkdown` sınırında RED gösterir. Implementer'a izin verilmeden önce bu dosya üyeliği ve içerik özeti dondurulur. Implementer ürün davranış kodu dışında testleri veya keşif kurallarını değiştiremez.

Son adayda asgari yerel paket komutu `rtk proxy npm run verify` olacaktır. Smoke script'i ayrıca yalnız onaylanmış yerel build başladıktan sonra loopback bağlantısı için çalıştırılabilir. Bu hazırlıkta ikisi de çalıştırılmadı. Tam test command ve hedef kriter, spec yazımından sonra WorkRecord'a ve EARS kabul kimliğine bire bir eşlenmelidir. Gerçek GitHub workflow/check sonucu gerekli sayılırsa SHA ve sağlayıcı sonucu ayrıca kaydedilmelidir. Production workflow'un main push/deploy olması nedeniyle pilot kabulü için deploy test edilmemelidir.

## Sınırlamalar

Issue veya PR oluşturulmadı. Registry güncellenmedi, çünkü erişim, doğrulama komutu, branch koruması ve gerçek native rol/yazım kanıtları eksik. Ürün ağacına erişim için bir defalık onaylı salt okunur araç izni kullanıldı. Test, build, dev-server, deploy ve Git işlemi çalıştırılmadı; yalnız git ve GitHub metadata'sı okundu. `main` üzerindeki mevcut workflow deployment'ı değiştirilmedi.
