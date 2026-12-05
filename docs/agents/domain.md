# Alan Dokümanları

Mühendislik becerilerinin kod tabanını incelerken bu deponun alan dokümanlarını nasıl tüketeceği.

## İncelemeden önce bunları oku

- Depo kökündeki **`GLOSSARY.md`**, veya
- Varsa depo kökündeki **`GLOSSARY-MAP.md`**: her bağlam için bir `GLOSSARY.md` dosyasına işaret eder. Konuyla ilgili olanların her birini oku.
- **`docs/kararlar/`**: üzerinde çalışacağın alana değen karar kayıtlarını oku (dosya adı biçimi `YYYYMMDDHHMM-konu.md`). Çok bağlamlı depolarda ayrıca `src/<bağlam>/docs/kararlar/` altındaki bağlama özgü kararlara bak.

Bu dosyalar yoksa **sessizce devam et**. Yokluğunu bildirme, baştan oluşturmayı önerme. `/domain-modeling` becerisi (`/grill-with-docs` ve `/improve-codebase-architecture` üzerinden erişilir) terimler veya kararlar gerçekten çözüldüğünde bunları tembel oluşturur.

## Dosya yapısı

Tek bağlamlı depo (çoğu depo; bu depo dâhil):

```
/
├── GLOSSARY.md
├── docs/kararlar/
│   ├── 202612020239-tarayici-port-semasi-ve-sayfa-sahipligi.md
│   └── 202612030515-canli-uyum-denetimi.md
└── araclar/
```

Çok bağlamlı depo (kök dizinde `GLOSSARY-MAP.md` varsa):

```
/
├── GLOSSARY-MAP.md
├── docs/kararlar/                     ← sistem geneli kararlar
└── src/
    ├── siparis/
    │   ├── GLOSSARY.md
    │   └── docs/kararlar/             ← bağlama özgü kararlar
    └── fatura/
        ├── GLOSSARY.md
        └── docs/kararlar/
```

## Sözlüğün kelime dağarcığını kullan

Çıktın bir alan kavramını adlandırdığında (sorun başlığı, yeniden düzenleme önerisi, hipotez, test adı), terimi `GLOSSARY.md` içinde tanımlandığı gibi kullan. Sözlüğün açıkça kaçındığı eş anlamlılara kayma.

İhtiyaç duyduğun kavram henüz sözlükte yoksa bu bir sinyaldir: ya projenin kullanmadığı bir dil üretiyorsun (yeniden düşün) ya da gerçek bir boşluk var (`/domain-modeling` için not et).

## Karar çelişkilerini bildir

Çıktın mevcut bir karar kaydıyla çelişiyorsa sessizce üzerine yazma, açıkça bildir:

> _`docs/kararlar/202612020239-tarayici-port-semasi-ve-sayfa-sahipligi.md` ile çelişiyor, ama yeniden açmaya değer çünkü…_
