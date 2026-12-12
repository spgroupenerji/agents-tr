---
description: "Kodla video üretimi ve seslendirme proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612121423"
---

# 06. Programatik Video (Kodla Video Üretimi)

> **Bu bölümü projeye kur (kopyala-yapıştır):** Ajanına şunu yaz: "Şu bağlantı listesindeki araçları yalnız çalıştığın projeye kur, global kurma, başka bölümleri kurma; katalog/paket kaydı olan satırları kur, katalog.json dislananlar listesindeki satırları gerekçesiyle atla, sınıflandırılmamış satır görürsen kurulumu durdurup bildir: (https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/06-programatik-video/linkler.md)
> Sade bağlantı listesi: [linkler.md](linkler.md). Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Kod yazarak doğrudan MP4/video render eden ve seslendirenler.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | kütüphane / CLI / skill | proje | HTML/CSS/JS ve animasyondan deterministik MP4 video üreten açık kaynak video çerçevesi; `brag` üretimini buna devreder. **Sınır:** Apache-2.0; Node ≥22.19; FFmpeg. | node-proje | `npx --no-install hyperframes doctor` · örnek proje MP4 render eder |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | kütüphane | proje | React bileşenleriyle programatik video render eder. **Sınır:** Node; Chrome; Remotion şirket lisansı; sürüm upstream. | node-proje | `npm ls @remotion/cli` · `package.json` bağımlılığı (CLI `--version` yardımı basıp 1 ile çıkar) |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) | skill | proje | Projeyi tek komutla kısa lansman videosuna çevirir; üretimi HyperFrames'e devreder. **Sınır:** Node 22+, FFmpeg, `npx --no-install hyperframes`, ağ. | skill-paketi (video) | `.agents/skills/brag/SKILL.md` · `ffmpeg -version` · `npx --no-install hyperframes doctor` |
| [leodavincs/kalem](https://github.com/leodavincs/kalem) | skill | proje | Kodla video: sahneleri motorlara böler, geçiş ve kareye kilitli ses ekler. **Sınır:** Node 22.12+, Python 3, FFmpeg, Chrome; MIT; `ortak/font` SIL OFL. | skill-paketi (video) + node-proje | `.agents/skills/kalem/SKILL.md` · `birlestir.py` örnek çıktısı |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | skill | proje | 99 film stiliyle kodla film üretir. **Sınır:** Node/FFmpeg/Python; ilk kullanımda kütüphaneyi `~/lemo-opuscar` altına indirir (proje dışı) — plan adımında açık onay kapısı; paket manifesti bu yan etkiyi gizlemez. | skill-paketi (video) | `.agents/skills/lemo-opuscar/SKILL.md` · `bash -n scripts/setup.sh` |
| [leodavincs/maskot](https://github.com/leodavincs/maskot) | CLI / skill | proje | 2B maskotu konuşturup sahneye koyar; Türkçe dudak senkronu; programatik videoda konuşan karakter katmanı olarak kullanılır. **Sınır:** Python 3.10+, FFmpeg, numpy/Pillow; MIT (örnekler MIT dışı). | python-venv + skill-paketi (video) | `maskot doctor` · `.agents/skills/maskot/SKILL.md` |
| [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) | CLI / kütüphane / MCP / skill | proje | Doğal dille istenen ses efektini kodla render eder: 922 tasarımlı katalog, eksik sesi kayıtlı parçalardan `earshot build` ile kurar; video ve arayüz sesleri için. **Sınır:** MIT; Python; CPU-only, ses modeli yok; PyPI'daki aynı ad başka projeye ait, GitHub'dan kurulur. | python-venv | `earshot make "gravel footsteps" -o step.ogg` ses dosyası üretir |
| [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | skill / MCP | proje | Ajanın yerel FFmpeg ile video ve ses düzenlemesini sağlar: kesme, birleştirme, yeniden çerçeveleme, hız, altyazı, kaplama, sessizlik temizliği, senkron, loudness, HDR→SDR ve teslim kontrolleri; 41 tipli araç, makine-okur sözleşme ve önce ölçüp sonra doğrulayan akış. **Sınır:** MIT; FFmpeg 6.1+ ve `ffprobe` PATH'te; Python 3.10+ standart kütüphane; Node 16+ yalnız `npx` kurulumu için; bulut/API anahtarı yok; isteğe bağlı yerel ASR motoru ilk kullanımda model indirir; MCP sunucusu paket içindedir, proje MCP girdisi ayrıca elle bağlanır. | skill-paketi (video) | `.agents/skills/ffmpeg-skill/SKILL.md` · `python .agents/skills/ffmpeg-skill/scripts/_contract.py doctor` · `ffmpeg -version` |
