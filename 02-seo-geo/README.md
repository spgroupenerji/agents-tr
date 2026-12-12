---
description: "SEO, GEO ve web araştırma araçları proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612120751"
---

# 02. SEO, GEO ve Web Araştırma

> **Bu bölümü projeye kur (kopyala-yapıştır):** Ajanına şunu yaz: "Şu bağlantı listesindeki araçları yalnız çalıştığın projeye kur, global kurma, başka bölümleri kurma; katalog/paket kaydı olan satırları kur, katalog.json dislananlar listesindeki satırları gerekçesiyle atla, sınıflandırılmamış satır görürsen kurulumu durdurup bildir: (https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/02-seo-geo/linkler.md)
> Sade bağlantı listesi: [linkler.md](linkler.md). Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [eyaprak/seo-expert](https://github.com/eyaprak/skills/tree/main/seo-expert) | skill | proje | Uçtan uca SEO içerik hattı: trend, araştırma, plan, kalite kapılı yazım ve yayına hazır HTML. **Sınır:** Node (kalite kapısı), ağ. | skill-paketi (seo-geo) | `.agents/skills/seo-expert/SKILL.md` ve `scripts/quality-gate.mjs` |
| [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) | CLI / MCP / skill | proje | GEO/AEO denetimi ve 0-100 puanlama. **Sınır:** Python; MCP için `[mcp]` eki; ağ. | python-venv + python-mcp + skill-paketi (seo-geo) | `geo --version` · proje MCP `geo-mcp` `tools/list` yanıtı |
| [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) | CLI | proje | Twitter, Reddit, YouTube, GitHub, Bilibili ve XiaoHongShu okuma/arama. **Kritik sınır:** İlk kullanımda kişisel Chrome'daki site girişini kendi özel tarayıcısına **kopyalar**; bağlayıcı sınır (KURULUM §0/7) çerez kopyalamayı yasaklar. Bu satır kurulmaz. | kurulmaz (sınır ihlali) | — |
| [AminForou/mcp-gsc](https://github.com/AminForou/mcp-gsc) | MCP | proje | Google Search Console verisini doğal dille sorgulama. **Sınır:** Python; OAuth veya servis hesabı JSON'u; `.env`; ağ. | python-venv + python-mcp | Proje MCP listesinde `mcp-gsc` · kimlik bilgisi yoksa yalnız `import gsc_server` doğrulanır |

## Paylaşılan kurulum altyapısı

Tüm proje bölümlerinin paylaşılan kurulum altyapısı `araclar/proje-kur/` altında durur: `katalog.json` (çalıştırılabilir kayıtlar), `PROJE-KURULUM.md` (sözleşme) ve `paketler/` (beceri paketi manifestleri). Diğer bölümler bu kayda göre kurulur; `proje-kur` betiği kataloğu oradan okur.
