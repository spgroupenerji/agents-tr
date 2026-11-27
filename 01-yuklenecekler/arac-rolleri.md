---
description: "Araç rolleri ve sahiplik: tek yazıcı/tek okuyucu, olay ve depo sahipliği, kaynak bütçesi, çakışma kuralları."
version: "v202611271636"
---

# Araç Rolleri ve Sahiplik

Tek yazıcı / tek okuyucu: aynı olayın, aynı verinin ve aynı sorunun tek sahibi olur. İkinci araç yalnız gözlemci kalır.

## Roller

| Rol | Sahip | Benzersiz kanıt | Devre dışı |
| --- | --- | --- | --- |
| Hafıza (epizodik) | claude-mem | Oturumlar arası gözlem ve bağlam | Karar kaydı olarak kullanılmaz |
| Karar (semantik) | repo karar kaydı (`docs/kararlar`) | Kod bağlı karar, tarih ve geçerlilik | trace karar defteri yalnız kod grafiği için |
| Bağlam sıkıştırma | context-mode | Büyük çıktıyı bağlam dışına taşır | Hook olarak kurulmaz; yalnız çağrı anında |
| Kod grafiği | trace-mcp | Sembol, çağrı ve etki grafiği | başka kod grafiği aracı kullanılmaz |
| Sembol ve düzenleme | serena | LSP referansı, güvenli düzenleme | — |
| Doküman | context7 | Sürüm ve API gerçeği | — |
| Tarayıcı denetim | chrome-devtools (`sarmala.mjs`) | DOM/CSS/ağ/konsol/performans denetimi ve görsel doğrulama; **varsayılan açık**, ilk araç çağrısında tembel açılır | Kişisel Chrome profiline dokunulmaz (`izole`/`harici`); `mevcut` yalnız açık portta |
| Tarayıcı eylem desteği | jev-ultrafast (`jev` + `browser-harness`) | `chrome-devtools` için destekleyici hızlı tıklama/yazma/form otomasyonu | `browser-harness-mcp` kurulmaz; yalnız `BU_CDP_URL` ile izin verilen tarayıcıya bağlanır |

## Olay sahipliği (hook)

| Olay | Sahip | Kural |
| --- | --- | --- |
| SessionStart | claude-mem | Tek enjeksiyon |
| PostToolUse | context-mode | Yalnız büyük çıktı; aynı çıktı ikinci kez işlenmez |
| Stop / SessionEnd | claude-mem | Tek özet |
| PreToolUse | yok | İkinci yazıcı yasak |

## Depo sahipliği

| Veri | Depo | Yazıcı | Yeniden üretilebilir |
| --- | --- | --- | --- |
| Gözlem ve karar | `~/.claude-mem` | claude-mem | Hayır, yedeklenir |
| Araç çıktısı | context-mode | context-mode | Evet |
| Kod grafiği | \`~/.trace\` | trace-mcp | Evet |
| Karar | \`docs/kararlar/\` | karar.mjs | Hayır, git ile taşınır |
| Repo kararı | `.trail/` (pilot) | Trail | Hayır |

## Kaynak bütçesi

- Sürekli daemon: yalnız claude-mem worker.
- trace-mcp: stdio, talep üzerine; `serve-http` daemon kapalı.
- context-mode: yalnız çağrı anında alt süreç.
- Üst sınır: eşzamanlı bir daemon ve bir geçici süreç.

## Çakışma kuralları

1. Aynı olayda iki hook varsa biri observer-only yapılır; sıralama belirsizse ikinci kaldırılır.
2. Aynı soruya iki araç cevap veriyorsa yönlendirme tablosu geçerlidir; ikinci çağrı yapılmaz.
3. Kurulumcu config'e yazmadan önce yedek alır, idempotent yazar, doğrular; kalıntı bırakırsa geri alır.
4. Sağlık sessiz kalamaz: kopuk MCP, ölü daemon ve port çakışması raporda görünür.

## Araç yüzeyi bütçesi

- Sürekli yük hedefi: 180 araç ve altı. `chrome-devtools` (~33 araç; `--slim` ile 3 araç) **varsayılan açıktır**. `rea` (229 araç) tersine mühendislik dışında kapalıdır.
- Görev özel araçlar (`rea`, `blender`, `mcp-gsc`, `geo-mcp`) yalnız o görevde açılır; açma ve kapama aynı release'te belgelenir.
