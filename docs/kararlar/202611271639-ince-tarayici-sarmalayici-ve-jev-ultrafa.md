---
id: 202611271639-ince-tarayici-sarmalayici-ve-jev-ultrafa
baslik: "Ince tarayici sarmalayici ve jev-ultrafast destegi"
tarih: 2026-11-27T16:39:45+03:00
durum: aktif
tur: mimari
ust: ""
kaynak: "oturum"
kod: ["araclar/tarayici/sarmala.mjs@9ed500b","KURULUM.md@9ed500b","01-yuklenecekler/arac-rolleri.md@9ed500b","01-yuklenecekler/envanter.md@9ed500b"]
---

# Ince tarayici sarmalayici ve jev-ultrafast destegi

sarmala.mjs baslangicta tarayici acmak yerine tarayici.json ayarini chrome-devtools-mcp bayraklarina (--executablePath, --isolated/--userDataDir veya --browserUrl) cevirir; tarayici ilk arac cagrisinda tembel acilir ve chrome-devtools tum platformlarda varsayilan acik tutulur. jev-ultrafast --with-executables-from browser-harness ile kurulur ve destekleyici guc olarak yalniz BU_CDP_URL uzerinden izin verilen tarayiciya baglanir.

## Kod bağı

- araclar/tarayici/sarmala.mjs
- KURULUM.md
- 01-yuklenecekler/arac-rolleri.md
- 01-yuklenecekler/envanter.md
