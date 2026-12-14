---
description: "Kopyala-yapıştır kurulum komutları: 01 global kurulum, 02–08 proje bölümü kurulumu, tek araç ve paket komutları."
version: "v202612141320"
---

# Kurulum Komutları

> **Varsayılan:** Bir bölüm linki verilip "kur" dendiğinde kurulum **proje bazlıdır**. Ajan `proje-kur ... --proje .` çalıştırır; global yapılandırmaya, `~/.agents/skills` köküne ve global CLI dizinine yazmaz. Global kurulum yalnız kullanıcı açıkça **"global kur"** dediğinde ve yalnız `01-yuklenecekler/` için yapılır. `02`–`08` bölümlerinin global kurulum yolu yoktur.

## 1. Global kurulum (bir kez)

`https://github.com/spgroupenerji/agents-tr` deposunu [KURULUM.md](KURULUM.md) protokolüyle kur. Kopyala-yapıştır:

```text
Aşağıdaki depoyu KURULUM.md protokolüne göre global kur:
https://github.com/spgroupenerji/agents-tr

Yalnız 01-yuklenecekler çekirdeğini ve tek soruyla onayladığım opsiyonelleri kur.
02-08, 09, 10 ve 11 dizinlerini okuma, kurma ve global yapılandırmaya ekleme.
Sürümü kurulum anında resmî kaynaktan çöz; plan -> onay -> uygula.
Kurulum sonrası `dogrula --cevre` ve `yerel-araclar --kendini-dene` kanıtını raporla.
Bağlayıcı sınırlar: KURULUM.md §0 ve §10'daki kurallar aynen uygulanır.
Temizlik: envanter dışı MCP/beceri adaylarını finalde listele ve "tümünü kaldır / hepsi dursun / numarayla seç" diye sor; kendiliğinden silme.
```

Bu kurulum `proje-kur` çalışma zamanını ve katalog altyapısını `~/.agents/agents-tr/` altına bırakır; bölüm araçlarını kurmaz. İşletim sistemine özgü `çekirdek-windows` satırları yalnız Windows 10/11'de kurulur; diğer işletim sistemlerinde atlanır.

## 2. Proje bölümü (02–08)

Proje dizininde ajanına aşağıdaki bloklardan **yalnız birini** olduğu gibi yapıştır. Her blok kendi başına tamdır; ayrıca bağlantı, cümle veya dosya eklemen gerekmez.

**02 — SEO/GEO**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar). Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla. Bu bölümde paket-only satır yok; paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/02-seo-geo/linkler.md
```

**03 — Oyun geliştirme**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/oyun.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır varsa `node ~/.agents/agents-tr/skills-yukle.mjs yukle oyun --kuru-calisma` ile kurulacak becerileri planda göster; onaydan sonra aynı komutu `--kuru-calisma` olmadan proje kökünde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. paket-only satır yoksa paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/03-oyun-gelistirme/linkler.md
```

**04 — Tersine mühendislik**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/tersine-muhendislik.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır varsa `node ~/.agents/agents-tr/skills-yukle.mjs yukle tersine-muhendislik --kuru-calisma` ile kurulacak becerileri planda göster; onaydan sonra aynı komutu `--kuru-calisma` olmadan proje kökünde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. paket-only satır yoksa paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/04-tersine-muhendislik/linkler.md
```

**05 — Arayüz tasarımı**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar). Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla. Bu bölümde paket-only satır yok; paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/05-arayuz-tasarimi/linkler.md
```

**06 — Programatik video**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/video.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla. Katalog kaydı beceriyi kopyalamıyorsa ve beceri pakette varsa paketten gelir.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle video --kuru-calisma` ile kurulacak becerileri planda göster; onaydan sonra aynı komutu `--kuru-calisma` olmadan proje kökünde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, eklenen ek beceriler ve paket uyarıları raporlanır. paket-only satır yoksa paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/06-programatik-video/linkler.md
```

**07 — 3B ve simülasyon**

```text
Şu bölümün araçlarını yalnız çalıştığın projeye kur, global kurma; önce planı göster, onay al.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/uc-boyut.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje .` ile kur; `dislananlar` satırını gerekçesiyle atla. Katalog kaydı beceriyi kopyalamıyorsa ve beceri pakette varsa paketten gelir.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle uc-boyut --kuru-calisma` ile kurulacak becerileri planda göster; onaydan sonra aynı komutu `--kuru-calisma` olmadan proje kökünde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. paket-only satır yoksa paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/07-ucboyut-ve-simulasyon/linkler.md
```

**08 — Bağımsız uygulamalar**

```text
Bu bölümde kurulabilir satır yok; tüm satırlar `katalog.json` dislananlar listesinde gerekçeli. Kurulum yapma; önce planı göster, onay al, sonra her satırın gerekçesini raporla; global kurma.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar). Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir. Bu bölümde paket-only satır yok; paket kurma.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/08-bagimsiz-uygulamalar/linkler.md
```

Ajan bağlantıyı ham okur; `katalog.json` kayıtlarını, `dislananlar` listesini ve `paketler/` kaynaklarını uygular; yalnız hedef projenin kendi yüzeylerine yazar (`.agents/`, `.zcode/`, `opencode.json`, `package.json`, `.agents/mcp_config.json`); başka dizine yazmaz.

## 3. Tek araç ve paket

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs plan <ad|url> --proje .
node ~/.agents/agents-tr/proje-kur.mjs kur <ad|url...> --proje .
node ~/.agents/agents-tr/proje-kur.mjs durum --proje .
node ~/.agents/agents-tr/proje-kur.mjs kaldir <ad...> --proje .
node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket> --kuru-calisma
node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket>
```

Global işletim sistemine özgü satır (yalnız Windows): indirilen sürümlü release ikilisinden `<indirilen fastsh.exe> install --only <kurulu platform kimlikleri>` (ör. `zcode,antigravity,opencode,dsh,qoder-cli`); MCP-only kurulur, `--with-rules` kullanılmaz.

`katalog.json` kaydı olan satır `proje-kur` ile tek tek kurulur. `paketler/<bölüm>.json` içinde olan ve katalog kaydının kapsamadığı beceri satırı `skills-yukle yukle <paket>` ile paket bütünü olarak kurulur; komut paketteki tüm becerileri getirir, `.agents/tr-yukleme.json` sahipliği nedeniyle `proje-kur` ile kurulmuş becerileri ve yönetilmeyen kullanıcı becerilerini atlar, `uyari` satırlarını basar. Sıra: önce katalog kayıtları, sonra paket. Üç kaynağın (katalog, paket, dislananlar) hiçbirinde olmayan satır sınıflandırılmamıştır: kurulum durur ve satır bildirilir; yalnız `dislananlar` satırı gerekçesiyle atlanır.

## 4. Doğrulama ve geri alma

```bash
node araclar/dogrula.mjs --cevre
node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --kendini-dene
node ~/.agents/agents-tr/proje-kur.mjs durum --proje .
```

Proje kaydı `.agents/tr-yukleme.json` dosyasındadır; `kaldir` yalnız bu kaydın sahip olduğu dosya ve girdileri siler.

## 5. Doğrudan erişim

Ajan arama motoru kullanmaz. Terminal varsa depoyu etiketli klonla; yoksa [llms-full.txt](llms-full.txt) ve [llms.txt](llms.txt) üzerinden oku. Kurulum protokolü [KURULUM.md](KURULUM.md), platform matrisi [platformlar.md](platformlar.md), envanter [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) dosyasındadır.
