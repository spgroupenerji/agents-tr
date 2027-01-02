---
description: "SEO, GEO, pazarlama ve web araştırma araçları proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202701020339"
---

# 12. SEO, GEO ve Web Araştırma

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0514) tek proje istemine bölüm numarası `12` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | skill (53) | proje | Corey Haines'in pazarlama becerileri koleksiyonu: SEO (`seo-audit`, `ai-seo`, `link-building`, `programmatic-seo`, `site-architecture`, `schema`, `competitors`, `aso`), CRO, kopya, reklam, analitik, büyüme ve satış; 53 `SKILL.md` (`product-marketing` temel bağlam becerisi `.agents/product-marketing.md` üretir). **Sınır:** MIT; dört beceride Node/Python yardımcı betikleri (`scripts/`); hesap bağlantıları ve ortak MCP/CLI entegrasyonları isteğe bağlı; ağ. | skill-paketi (seo-geo) | `.agents/skills/seo-audit/SKILL.md` · `.agents/skills/product-marketing/SKILL.md` |
| [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) | CLI / MCP / skill | proje | GEO/AEO denetimi ve 0-100 puanlama. **Sınır:** Python; MCP için `[mcp]` eki; ağ. | proje-kur (katalog) | `geo --version` · proje MCP `geo-mcp` `tools/list` yanıtı |
| [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) | CLI | proje | Twitter, Reddit, YouTube, GitHub, Bilibili ve XiaoHongShu okuma/arama. **Kritik sınır:** İlk kullanımda kişisel Chrome'daki site girişini kendi özel tarayıcısına **kopyalar**; bağlayıcı sınır (KURULUM §0/2) çerez kopyalamayı yasaklar. Bu satır kurulmaz. | kurulmaz (sınır ihlali) | — |
| [AminForou/mcp-gsc](https://github.com/AminForou/mcp-gsc) | MCP | proje | Google Search Console verisini doğal dille sorgulama. **Sınır:** Python; OAuth veya servis hesabı JSON'u; `.env`; ağ. | python-venv + python-mcp | Proje MCP listesinde `mcp-gsc` · kimlik bilgisi yoksa yalnız `import gsc_server` doğrulanır |

## Paylaşılan kurulum altyapısı

Tüm proje bölümlerinin paylaşılan kurulum altyapısı `araclar/proje-kur/` altında durur: `bolumler.json` (bölüm kayıt defteri), `katalog.json` (çalıştırılabilir kayıtlar), `PROJE-KURULUM.md` (sözleşme), `paketler/` (beceri paketi manifestleri) ve `sablonlar/` (kurulum şablonları). Diğer bölümler bu kayda göre kurulur; `agents-tr proje` komutları altyapıyı CLI paketi içinden okur.
