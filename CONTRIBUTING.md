# Support AI™ Code katkı rehberi

Türkçe veya İngilizce katkı yapabilirsin. Terminal deneyimini, ajanları, model bağlantılarını ve testleri geliştirmek için [tartışma aç](https://github.com/AbdulsamedKuzan/support-ai-code/discussions) veya küçük bir değişiklik gönder.

| Alan | Başlangıç dosyası | Kontrol |
| --- | --- | --- |
| Terminal tasarımı | [terminal.js](src/terminal.js) | Dar ekranda ve NO_COLOR ile anlaşılır bir çıktı üret. |
| Yeni ajan | [agent.js](src/agent.js) | Salt okunur rollerde hiçbir yazma işlemi gerçekleşmemeli. |
| Yeni araç | [protocol.js](src/protocol.js) ve [agent.js](src/agent.js) | İzin kontrolü, ret ve iptal senaryolarını test et. |
| Topluluk modeli | [provider.js](src/provider.js) | Model keşfi, seçim, zaman aşımı, uzak erişim ve hata durumlarını yapay verilerle test et. |
| Örnek proje | [examples](examples) | Küçük, tekrar üretilebilir bir senaryo ve beklenen sonucu paylaş. |

## Değişiklik gönderme

1. Depoyu çatalla. Tek bir sorunu ele alan bir dal aç.
2. `npm ci --ignore-scripts` çalıştır. Hata düzeltmesine hatayı yeniden üreten bir test ekle.
3. `npm test` ve `node src/cli.js --demo` çalıştır. Kişisel verileri ve makineye özgü dosya yollarını kaldır.
4. Pull request açıklamasında kullanıcıya etkisini, önceki ve yeni davranışı ve test sonuçlarını yaz. Apache 2.0 kapsamında paylaşmaya yetkili olduğun kodu gönder.

## Masaüstüne geçiş

Bu deponun kapsamı terminal ajanıdır. Bir katkı terminalde kararlı çalışırsa kullanıcı geri bildirimleri, lisans uyumu, izinler, performans ve regresyon testleri incelenir. Uygun bulunan katkılar ayrı bir masaüstü değişikliği olarak değerlendirilebilir. Birleştirme, masaüstüne otomatik dağıtım başlatmaz.

English contributions are welcome. Fork, add a failing test, make a focused change and run the commands above. Describe the new behavior and data flows. The desktop integration decision is separate.

[Topluluk kuralları](CODE_OF_CONDUCT.md) · [Güvenlik](SECURITY.md)
