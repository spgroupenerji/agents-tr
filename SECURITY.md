---
description: "Güvenlik politikası: raporlama yolu, kapsam ve desteklenen sürümler."
version: "v202612120644"
---

# Güvenlik Politikası

## Kapsam

Bu politika; depodaki belgeleri (`KURULUM.md`, envanter, platform matrisi) ve `araclar/` altındaki betikleri kapsar. Üçüncü taraf araçların kendi açıkları ilgili aracın deposuna bildirilir; bu depoda yalnız envanterdeki yanlış sürüm ya da yanlış kurulum talimatı raporlanır.

## Desteklenen sürümler

Yalnız en yeni `vYYYYMMDDHHMM` etiketi desteklenir.

## Bildirim

- **Özel bildirim:** GitHub'da depo sayfasının **Security** sekmesinde **Report a vulnerability** düğmesi (özel bildirim etkinse). Açıklamayı, etkilenen sürümü ve yeniden üretme adımlarını ekleyin.
- **E-posta:** info@spgroupenerji.com; konuya "agents-tr güvenlik" yazın.
- Açığı herkese açık sorun ya da tartışma olarak açmadan önce bildirin; ayrıntıyı herkese açık yerde paylaşmayın.

## Hedef süreler

| Adım | Süre |
| --- | --- |
| İlk yanıt | 3 iş günü |
| Değerlendirme ve düzeltme planı | 10 iş günü |

## Kullanıcılar için temel sınırlar

- Kurulum **plan → onay → uygula** ilkesiyle çalışır: kullanıcı açıkça "onaysız kur" demedikçe onay alınmadan hiçbir dosyaya yazılmaz, hiçbir süreç başlatılmaz.
- Kurulum yalnız etiketli sürümden ve doğrulanmış klandan yapılır; hareketli `main` dalı kurulum kaynağı değildir.
- Paketler kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümle kurulur ve çözülen sürüm komuta yazılır; telemetri, kullanım istatistiği ve güncelleme denetimi varsayılan kapalıdır.
- Ajanlar yalnız kullanıcıların ayırdığı Chrome'u kullanır; kişisel Chrome'a dokunulmaz.
- Depoya secret, token, şifre ya da kişisel veri girilmez.
