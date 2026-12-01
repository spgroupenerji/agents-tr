---
id: 202612020239-tarayici-port-semasi-ve-sayfa-sahipligi
baslik: "Tarayici port semasi, sayfa sahipligi ve kurulumda Chrome secimi"
tarih: 2026-12-02T02:39:00+03:00
durum: aktif
tur: mimari
ust: "202611271639-ince-tarayici-sarmalayici-ve-jev-ultrafa"
kaynak: "oturum"
kod: ["araclar/tarayici/cekirdek.mjs@v202612020239","araclar/tarayici/kopru.mjs@v202612020239","araclar/tarayici/sarmala.mjs@v202612020239","araclar/dogrula.mjs@v202612020239","KURULUM.md@v202612020239","01-yuklenecekler/envanter.md@v202612020239","01-yuklenecekler/arac-rolleri.md@v202612020239"]
---

# Tarayici port semasi, sayfa sahipligi ve kurulumda Chrome secimi

**Sorun (2026-12-02 ölçümü):** DSH sarmalayıcısının köprüsü `127.0.0.1:9222`'ye oturduktan iki dakika sonra kullanıcı ayrılan Chrome'u aynı portla elle açtı; Chrome IPv4 `bind()` hatasıyla `[::1]:9222`'ye düştü. Denetçi port haritasını `netstat -ano -p TCP` (yalnız IPv4) ile çıkarıyor ve sağlığı yalnız `127.0.0.1`'den yokluyordu; Chrome'u göremeyince aynı profille ikinci örneği başlattı, Chrome singleton'u komutu açık örneğe devretti ve köprü 502 döndü. Köprü ile gerçek Chrome aynı aralığı (9222–9240) paylaşıyordu.

**Karar:**
- Chrome `chromePortlari` (9222–9228) aralığında kalır; köprüler ajan başına sabit dörtlü aralıkta: DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247; kimliksiz oturumlar 9248–9260. Kimlik platform MCP girdisinde `env.TARAYICI_AJAN`.
- Denetçi IPv6 dinleyicileri de görür, sağlığı iki çevrim adresinde yoklar ve köprüyü sağlıklı olana yönlendirir; iki denetçinin aynı anda ilk örneği açmasını kayıt dosyası kilidi engeller; kullanıcının elle açtığı (benimsenen) örnek `kapat` ile kapatılmaz.
- Tek paylaşımlı örnek, kullanıcının ayırdığı Chrome'un **kendi profiliyle** çalışır (girişler paylaşılır, izole profil açılmaz). Ajanlar arası yalıtım sayfa düzeyindedir: chrome-devtools-mcp 1.14.0 sayfa kimliği yönlendirmesi (`--pageIdRouting`), arka plan sekmeleri ve kural (new_page → pageId → close_page). Sert duvar yoktur; sert duvar yalnız izole bağlamda olur ve girişleri paylaşmaz.
- Kurulumda Chrome seçimi zorunlu sorudur (KURULUM.md Aşama 3a); `dogrula.mjs --cevre` `tarayici.json`'u, ayrılan Chrome'u ve her platformun `TARAYICI_AJAN`'ını denetler.

**Ölçülen gerçekler:** Chrome 153 boş portta yalnız `127.0.0.1` dinler; IPv4 doluysa `[::1]`'e düşer ve çalışır; aynı profille ikinci başlatma 61 ms'de çıkış kodu 21 ile devredilir ve yeni pencere açmaz. Chrome 136 ve üzeri kendi varsayılan veri dizininde `--remote-debugging-port`'u yok sayar (developer.chrome.com, 17.03.2025); Chrome for Testing eski davranışı korur.

## Kod bağı

- araclar/tarayici/cekirdek.mjs
- araclar/tarayici/kopru.mjs
- araclar/tarayici/sarmala.mjs
- araclar/dogrula.mjs
- KURULUM.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
