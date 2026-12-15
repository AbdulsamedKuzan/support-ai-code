# Support AI™ Code kullanım senaryoları

Aşağıdaki komutları depo kökünde çalıştır. İlk senaryo için yerel model gerekmez. Diğerlerinde sonuç seçtiğin modele göre değişir.

<a id="sepet"></a>
## 1. Sepetteki sıfır adet hatasını bul

```sh
node src/cli.js --demo
node src/cli.js review "Bir ürün 90 TL. Adet 0, 2 veya undefined ise sonuçları açıkla." examples/cart.js
node src/cli.js build "0 adedi koru. Yalnızca null ve undefined için varsayılan 1 olsun." examples/cart.js
```

[cart.js](../examples/cart.js) kasıtlı bir hata içerir. İlk sürümde sıfır girildiğinde bir ürünün tutarı döner. Düzeltmeden sonra sırasıyla 0, 180 ve 90 beklenir. Dosya adını ve değişen satırları incele. Onayladığın taslak geçici dizinde aynı göreli yola kaydedilir.

<a id="okuma"></a>
## 2. Okuma listesini bir rapora çevir

```sh
node src/cli.js build "Her kitap için kalan sayfayı hesapla. Bitmişleri ayır ve sonucunu rapor.md olarak hazırla." examples/reading-list.json
```

[Örnek listede](../examples/reading-list.json) bir kitap bitmiş, ikisi devam ediyor. Kalan toplam 316 sayfa olmalı. Başlıkları ve hesabı kontrol ederek taslağı kabul et.

<a id="test"></a>
## 3. Türkçe karakterler için birim testi yaz

```sh
node src/cli.js tests "node:test ile İstanbul, ışık, boşluklar ve boş metin için test taslağı oluştur." examples/labels.js
```

[Etiket yardımcısında](../examples/labels.js) `istanbul` metninin `İSTANBUL`, `ışık` metninin `IŞIK` olmasını bekle. Üretilen testleri ve içe aktarma yollarını incele. Uygun bulursan yalıtılmış bir geliştirme ortamında çalıştır. Ajan kendiliğinden test komutu çalıştırmaz.

<a id="ajan"></a>
## 4. Ajanın kararlarını incele

```sh
node src/cli.js explain "Dosya yazma onayı nasıl işliyor? Tekrarlanan araç çağrısı nerede durduruluyor?" src/agent.js src/cli.js
```

Yanıtı kodla karşılaştır. Salt okunur rolün yazmayı engellediği, taslağın onay beklediği ve onaylanan değişikliğin ayrı dizine kaydedildiği yerleri bul.

<a id="model"></a>
## 5. Model sunucusunu değiştir

LM Studio veya llama.cpp sunucun `127.0.0.1:1234` adresinde OpenAI uyumlu bir API sunuyorsa PowerShell’de şu komutları kullan.

```powershell
$env:SAC_PROVIDER = "compatible"
$env:SAC_BASE_URL = "http://127.0.0.1:1234/v1"
node src/cli.js --models
npm start
```

macOS ve Linux için aynı ayarları tek komuta uygulayabilirsin.

```sh
SAC_PROVIDER=compatible SAC_BASE_URL=http://127.0.0.1:1234/v1 npm start
```

Model listesi boşsa sunucunun çalıştığını ve doğru portu kullandığını kontrol et. Sunucun listeleme sunmuyorsa `SAC_MODELS` değişkenine sunucunun beklediği tam model adını yaz. Model bir işlemi sürekli tekrarlıyorsa oturumu `/clear` ile temizleyip görevi küçült. Dosya değişikliği olup olmadığını `/diff` ile kontrol et.
