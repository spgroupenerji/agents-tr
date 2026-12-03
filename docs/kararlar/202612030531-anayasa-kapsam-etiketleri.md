---
id: 202612030531-anayasa-kapsam-etiketleri
baslik: "Anayasa kapsam etiketleri: §6, §8, §9 ve §11 başlıklarında uygulama alanı"
tarih: 2026-12-03T05:31:00+03:00
durum: aktif
tur: kural
kaynak: "kullanıcı kararı"
kod: ["AGENTS-tr.md@v202612030531","AGENTS-en.md@v202612030531","README.md@v202612030531"]
---

# Anayasa kapsam etiketleri: §6, §8, §9 ve §11 başlıklarında uygulama alanı

**Sorun:** Anayasadaki §6 (kod kalitesi), §8 (güvenlik), §9 (hata yönetimi) ve §11 (sürümleme) kuralları yazılım üretmeyen görevlerde de her oturumda bağlama giriyor. Kullanıcı bu kuralların deneyimden çıktığını ve **içeriklerinin eksilmemesi** gerektiğini belirtti; sorun kural metni değil, hangi görevde uygulanacağının görünür olmaması.

**Karar:** Yalnız dört bölüm başlığına tek parantezlik kapsam etiketi eklendi; kural metinleri ve numaraları değişmedi:
- `## 6. Kod Kalitesi (kapsam: yazılım üretimi)`
- `## 8. Güvenlik (kapsam: yazılım, veri ve dış girdi)`
- `## 9. Hata Yönetimi (kapsam: yazılım ve otomasyon)`
- `## 11. Sürümleme ve Yayın (kapsam: sürümlenen teslim)`

İngilizce çeviri aynı etiketlerin İngilizcesini taşır (`scope: ...`). Bu, ikinci kural katmanı değildir: aynı dosya, aynı kural numaraları, ek bir yükleme mekanizması yok.

**Ölçülen:** `AGENTS-tr.md` 22.937 → 23.059 kod noktası (+122), 24.000 sınırının 941 altında. Kural sayısı TR 68, EN 68; bölüm ve kural numaraları eşit.

**Alternatifler:**
- Hiç dokunmamak: en güvenli; ancak kod dışı görevlerde kuralların yanlış uygulanma riski görünür kalmaz.
- Çekirdek + disiplin dosyalarına bölmek: ikinci kural katmanı, içerik drifti ve platformlar arası yükleme farkı nedeniyle reddedildi.
- §8'i bir beceriye taşımak: içerik kaybı ve sürüm ayrılığı riski; kullanıcının "içerik eksilmesin" şartıyla çelişir.
- Çalışma anında kural yönlendirici: karmaşık ve test edilmemiş; şimdilik ertelendi.

**Sonuç ve geri alma:** Kural içeriği git geçmişinde ve mevcut metinde aynen durur; değişiklik yalnız dört başlık satırıdır. Geri alma, bu commit'i geri almaktır. Kapsam etiketi bir kuralı gevşetmez; yalnız hangi görevde uygulanacağını görünür kılar.

## Kod bağı

- AGENTS-tr.md
- AGENTS-en.md
- README.md
