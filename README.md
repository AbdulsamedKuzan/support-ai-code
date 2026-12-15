# Support AI™ Code

**Terminalde kendi modelinle kod yaz.** Dosya seç, bir görev ver, satır satır değişikliği incele. Kabul ettiğin taslaklar ayrı bir klasöre kaydedilir. Projedeki asıl dosyalar korunur.

[English](docs/EN.md) · [Kullanım senaryoları](docs/SCENARIOS.md) · [Katkı rehberi](CONTRIBUTING.md) · [Tartışmalar](https://github.com/AbdulsamedKuzan/support-ai-code/discussions) · [Apache 2.0](LICENSE)

![Support AI™ Code terminalinde sıfır adet hatasının bulunması ve değişikliğin önizlemesi](docs/media/demo.png)

*Çevrimdışı demonun gerçek terminal çıktısı. Sabit örnek yanıt, ajanın dosya okuma ve düzenleme araçlarından geçer.*

## İlk deneme

[Node.js](https://nodejs.org/) 22.14 veya üzeriyle çalışır. Demoyu denemek için model veya Support AI™ hesabı gerekmez.

```sh
git clone https://github.com/AbdulsamedKuzan/support-ai-code.git
cd support-ai-code
npm ci --ignore-scripts
node src/cli.js --demo
```

## Kendi modelinle çalış

[Ollama](https://ollama.com/) açıkken yüklü bir model kullanabilir veya aşağıdaki örnek modeli indirebilirsin. Model indirmenin gerektirdiği disk ve bellek miktarı modele göre değişir.

```sh
ollama pull qwen2.5-coder:7b
node src/cli.js --models
npm start
```

Terminal oturumunda şu satırları sırayla gir.

```text
/add examples/cart.js
/agent review
Sıfır ürünlük bir sepetin ücreti neden sıfır çıkmıyor?
/agent build
Sıfırı koru. Adet belirtilmemişse varsayılan 1 olsun.
/diff
/quit
```

Önerilen değişikliği kabul etmek için `e`, reddetmek için Enter kullan. Çıkışta onaylanan dosyalar geçici bir klasöre yazılır. Terminalde gösterilen konumdan alıp incele. Sistem geçici dosyaları temizlemeden önce saklamak istediklerini proje klasörüne taşı.

## Bir göreve uygun ajan seç

| Ajan | Deneyebileceğin görev | Yetki |
| --- | --- | --- |
| `review` | [Sepet hesabındaki hatayı bul](docs/SCENARIOS.md#sepet) | Salt okunur |
| `build` | [Bir Markdown okuma özeti hazırla](docs/SCENARIOS.md#okuma) | Onaylı taslak |
| `tests` | [Türkçe harf dönüşümünü test et](docs/SCENARIOS.md#test) | Onaylı taslak |
| `explain` | [Ajanın kendisini incele](docs/SCENARIOS.md#ajan) | Salt okunur |

Bir görev için oturum açmadan da çalışabilirsin.

```sh
node src/cli.js --model qwen2.5-coder:7b review "Sınır durumlarını incele" examples/cart.js
```

İstersen depo kökünde `npm link --ignore-scripts` ile `sac-community` komutunu yerel olarak bağla. Sonra kendi projenin kök dizininden `sac-community` çalıştırabilirsin. Dosya yolları bulunduğun dizine göre yazılır.

![Support AI™ Code yardım ekranı ve kullanılabilir komutlar](docs/media/commands.png)

| Oturum komutu | İşlevi |
| --- | --- |
| `/add yol` ve `/files` | Tek bir UTF-8 dosyası ekler ve açık dosyaları listeler. Windows’ta da yol ayracı olarak `/` kullan. |
| `/agent review` | Ajanı değiştirir. `/agent` ile seçenekleri gösterir. |
| `/model` ve `/model ad` | Modelleri listeler veya değiştirir. Model değiştiğinde sohbet geçmişini temizler. |
| `/diff` | Kabul edilen taslakları başlangıçtaki içerikle karşılaştırır. |
| `/clear` | Seçili dosyaları koruyarak konuşmayı temizler. |
| `/quit` | Kabul edilen taslakları geçici klasöre kaydeder ve çıkar. |

## Ollama, LM Studio ve llama.cpp

| Ortam değişkeni | Varsayılan ve kullanım |
| --- | --- |
| `SAC_PROVIDER` | `ollama` veya OpenAI uyumlu sunucular için `compatible` |
| `SAC_BASE_URL` | Ollama için `http://127.0.0.1:11434`, uyumlu sunucu için `http://127.0.0.1:1234/v1` |
| `SAC_MODELS` | İsteğe bağlı, virgülle ayrılmış model adları. Keşfi atlar. İlk model varsayılan olur. |
| `SAC_API_KEY` | Gerekiyorsa özel ortamında ayarla. Anahtarı depoya veya ekran görüntüsüne koyma. |
| `SAC_ALLOW_REMOTE` | Güvendiğin uzak bir HTTPS hizmetini kullanabilmek için `1` yap. İlk model isteğinde terminal ayrıca onay sorar. |

[Bağlantı örnekleri ve sık karşılaşılan sorunlar](docs/SCENARIOS.md#model)

## Kapsam ve güvenlik

Bu depo **yalnızca açık kaynak terminal ajanını** içerir. Masaüstü uygulaması, web arayüzü, ücretli servisler, hesaplar ve marka varlıkları ayrı kalır. Topluluk katkıları inceleme ve testten sonra masaüstüne alınmak üzere ayrıca değerlendirilebilir.

Ajan komut çalıştırmaz. Oluşturduğu testleri kontrol edip kendin çalıştır. Model yanıtları hatalı olabilir. Seçtiğin dosyaların adları, isteklerin, sohbet ve araçların okuduğu içerikler yapılandırdığın modele gönderilebilir. Uzak bir model hizmetinin kendi ücretleri ve veri saklama şartları olabilir. Gizli bilgi ekleme.

Sınırlar oturum başına 40 dosya ve 300.000 karakter, dosya başına 60.000 karakter, okuma başına 24.000 karakter ve görev başına 12 model adımıdır. Büyük dosyalar için hedefli düzenleme iste.

[Katkı yap](CONTRIBUTING.md) · [Güvenlik bildirimi](SECURITY.md) · [Topluluk kuralları](CODE_OF_CONDUCT.md) · [Resmî hizmet koşulları](https://asksupportai.com.tr/legal#terms)

K·AION bu depoyu [Apache 2.0](LICENSE) kapsamında sunar. Topluluk kuralları yönetilen proje alanlarında, hizmet koşulları resmî hizmetlerde geçerlidir. Bu kurallar açık kaynak lisansına ek kullanım kısıtı getirmez.
