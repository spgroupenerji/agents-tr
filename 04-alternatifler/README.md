---
description: "Zorunlu katalogdan çıkarılan, ihtiyaç halinde kurulabilecek kod zekâsı, hafıza, tasarım, video ve metin alternatifleri."
version: "v202612030336"
---

# Alternatifler

> Sade bağlantı listesi: [linkler.md](linkler.md)

Bu dizin, zorunlu kurulum kataloğundan ([01-yuklenecekler](../01-yuklenecekler/README.md)) çıkarılan araçları alternatif olarak saklar. Zorunlu taban: dosya keşfi ve kalite kapısı ripwire, sembol grafiği ve öğrenme Trail-Code, LSP düzenleme serena; karar katmanı Trail learnings. Buradakiler yalnız ihtiyaç halinde kurulur ve kurulum protokolü bu dizine dokunmaz.

## 1. Kod Zekâsı ve Hafıza Alternatifleri

- https://github.com/nikolai-vysotskyi/trace-mcp - Framework farkındalıklı kod grafiği MCP sunucusu (MIT; 91 framework, PHP'de yalnız Laravel ailesi). 2026-11-28'de zorunlu katalogdan çıkarıldı: tek bakımcı ve düşük benimsenme; `trace init` algılanan tüm istemcilere yazıyor ve proje köküne `AGENTS.md`/`CLAUDE.md` bloğu ekliyor; görev başarısına etkisine dair bağımsız ölçüm yok. Laravel ağırlıklı bir projede sembol grafiği rolü için Trail-Code yerine düşünülebilir.
- https://github.com/thedotmack/claude-mem - Oturum gözlemlerini hook'la yakalayıp model ile gözleme sıkıştıran ve ilgili bağlamı sonraki oturumlara enjekte eden kalıcı hafıza sistemi (Apache-2.0). 2026-11-28'de zorunlu katalogdan çıkarıldı: gözlem üretimi bir sağlayıcı aboneliği ya da anahtarı ister, iki arka plan süreci çalıştırır, ZCode bütünleşmesi Windows'ta resmî olarak test edilmemiştir. Otomatik epizodik katman istenirse kurulur: `npx claude-mem@17.0.2 install --ide <etkin ajan>`, `CLAUDE_MEM_REDACT_ENABLED=true`, `CLAUDE_MEM_AUTO_UPDATE=false`, telemetri kapalı; karar kanıtı olarak kullanılmaz.
- https://github.com/abhigyanpatwari/GitNexus - Kod tabanını yerel bilgi grafiğine çıkarıp bağımlılık ve "blast radius" sorgularını MCP/CLI üzerinden yanıtlayan motor (zorunlu katalogdan çıkarıldı; alternatif; ticari olmayan kullanım lisansı).
- https://github.com/colbymchenry/codegraph - Rust çekirdekli, SQLite tabanlı yerel bilgi grafiği: kod değişikçe izleyiciyle eşitlenir, sembol ve akış sorgularını MCP'den sunar, `codegraph affected` ile değişiklikten etkilenen testleri bulur (MIT). Laravel dışı PHP+React projelerinde sembol grafiği alternatifi: DSH için resmî kurulum hedefi, ZCode'da elle MCP girdisi.
- https://github.com/Graphify-Labs/graphify - Kod, doküman, SQL şeması ve PDF'leri yerel AST ayrıştırmasıyla sorgulanabilir bilgi grafiğine çeviren beceri/MCP (zorunlu katalogdan çıkarıldı; alternatif).

## 2. Tasarım ve Video Beceri Alternatifleri

- https://github.com/anthropics/skills/tree/main/skills/frontend-design - Anthropic'in `frontend-design` becerisi: arayüz tasarımı kuralları ve estetik kararlar; `anthropics/skills` deposunda (eski `anthropics/claude-code` yolu 2026-11-28'de 404 veriyordu, kaynak taşınmış). 2026-11-29'da zorunlu katalogdan çıkarıldı; ihtiyaç halinde `git clone --depth 1` ile `anthropics/skills` deposu alınıp `skills/frontend-design/` klasörü beceri dizinine kopyalanır.
- https://github.com/nateherkai/herk-edit-kit - Codex veya Claude Code ile video, Reels ve YouTube Shorts kurgusu; HyperFrames + GSAP tabanlı, 15 beceri ve 406 motion-graphics kartı. 2026-11-29'da zorunlu katalogdan çıkarıldı; ihtiyaç halinde `git clone --depth 1` + `npm ci` + `npm run setup` ile `.agents/skills/` altındaki beceriler beceri dizinine kopyalanır.

## 3. Metin ve İçerik Alternatifleri

- https://github.com/SHADOWPR0/beautiful_prose - İngilizce düzyazıyı modern yapay zekâ kalıplarından (em dash, "şu değil bu" kurgusu, terapötik ton, dolgu) arındıran katı üslup sözleşmesi; her isteğe kayıt, yoğunluk, sıcaklık ve uzunluk etiketiyle yön verilir. 2026-12-03'te zorunlu katalogdan çıkarıldı; yerine Türkçe `turkish-anti-ai-skill` kataloğa alındı.
