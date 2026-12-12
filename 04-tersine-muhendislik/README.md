---
description: "Tersine mühendislik beceri paketleri proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612120751"
---

# 04. Tersine Mühendislik

> **Bu bölümü projeye kur (kopyala-yapıştır):** Ajanına şunu yaz: "Şu bağlantı listesindeki araçları yalnız çalıştığın projeye kur, global kurma, başka bölümleri kurma; katalog/paket kaydı olan satırları kur, katalog.json dislananlar listesindeki satırları gerekçesiyle atla, sınıflandırılmamış satır görürsen kurulumu durdurup bildir: (https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/04-tersine-muhendislik/linkler.md)
> Sade bağlantı listesi: [linkler.md](linkler.md). Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [aicodeking/leanrea](https://github.com/aicodeking/leanrea) | skill | proje | Hedef türüne göre en hızlı tersine mühendislik komutunu seçtirir. **Sınır:** Harici araçlar (`otool`, `jadx`, `binwalk`); platform. | skill-paketi (tersine-muhendislik) | `.agents/skills/leanrea/SKILL.md` |
| [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) | skill | proje | Uygulamayı inceleyip yeniden kuran 12 `replica-*` becerisi. **Sınır:** Harici derleme/inceleme araçları; platform. | skill-paketi (tersine-muhendislik) | `.agents/skills/replica-recon/SKILL.md` ve `replica-build/SKILL.md` |
