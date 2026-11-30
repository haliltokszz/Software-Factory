# ChronoPlan landing için pilot hazırlığı

**Durum: Hazırlık tamam. Yönetilen pilot başlamadı.** Bu not yerel ve uzak durumun salt okunur görüntüsüdür. Yeni Issue, iş paketi, native görev, çalışma dalı veya ürün değişikliği oluşturulmadı.

## Önerilen düşük riskli aday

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
