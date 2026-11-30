# Yerel teslim kanıtı

`record-check.mjs` onaylı tek komutu çalıştırır ve `.json` kayıt ile aynı isim köküne sahip ham `.txt` çıktı yazar. Çıkış kodu komutun sonucu içindir. Koordinatör teslim değerlendirmesi için aşağıdaki girdiyi iş paketi, doğrudan insan onayı ve güncel yerel gözlemlerden hazırlar.

```powershell
rtk proxy node verification/validate-delivery.mjs --input work/delivery-input.json
```

| Alan | Kaynak |
| --- | --- |
| `registry` | Güncel `projects.json` içeriği |
| `work` | Yetkili Issue'dan okunan güncel WorkRecord |
| `scopePath` | Dondurulmuş CTO 2 spec dosyası |
| `approvedScopeHash` | Bağımsız doğrulanmış insan kararına bağlanan ham dosya SHA256 |
| `checkoutRoots` | Repo kimliğinden bağımsız gözlenmiş aday checkout kökünün mutlak yoluna eşleme |
| `runsDirectory` | Recorder kayıt ve çıktılarının bulunduğu güvenilir mutlak dizin |
| `runs` | Koordinatörün kronolojik olarak sakladığı `{ "checkId": "…", "recordFile": "<uuid>.json" }` kayıtları |

Her denemeyi aynı checkpoint'te sırayla kaydet. Aynı kontrol tekrar koştuysa son referansı doğrulat. Son deneme kayıt üretemediyse kontrolü bloke et. Koordinatör listenin tamlığını ve güncel checkout/HEAD'i bağımsız doğrular. CLI, verilen listedeki son referansı inceler ve komut çalıştırmaz.

Doğrulayıcı, scope byte hash'ini ve `factory-checks` listesini, onaylı check kimliğini, gerçek checkout içindeki canonical cwd'yi, tam ve sıralı argv'yi, Issue/sürüm/repo/aday SHA'sını, temiz checkout ve komut sonucunu, ham `.txt` SHA256'sını denetler. Eksik veya başarısız son kayıt teslimi bloke eder. CI ya da manuel kontrol gerekiyorsa sağlayıcı ve gözlem kanıtı ayrı incelenir. Yerel CLI bunlar yerine başarı vermez.

Review öncesi EARS, test yüzeyi ve ürün talimatı kanıtını da bağla. Yerel check sonucu Spec/Coding kararı ya da CTO 3 onayı sağlamaz. [Spec ve TDD sözleşmesi](../docs/agents/spec-and-tdd.md).
