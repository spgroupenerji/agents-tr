---
description: "Oyun geliştirme beceri paketleri proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612120751"
---

# 03. Oyun Geliştirme

> **Bu bölümü projeye kur (kopyala-yapıştır):** Ajanına şunu yaz: "Şu bağlantı listesindeki araçları yalnız çalıştığın projeye kur, global kurma, başka bölümleri kurma; katalog/paket kaydı olan satırları kur, katalog.json dislananlar listesindeki satırları gerekçesiyle atla, sınıflandırılmamış satır görürsen kurulumu durdurup bildir: (https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/03-oyun-gelistirme/linkler.md)
> Sade bağlantı listesi: [linkler.md](linkler.md). Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | skill | proje | 77 oyun geliştirme becerisi ve `gamedev-router` (Godot, Unity, Unreal, Ebitengine, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame, Roblox). **Sınır:** Apache-2.0; motor becerileri; `godot-export` → `godot-export-game`. | skill-paketi (oyun) | `.agents/skills/gamedev-router/SKILL.md` ve motor becerileri görünür |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | skill | proje | Three.js ve React Three Fiber için 13 güncel API becerisi. **Sınır:** MIT; Node (örnekler). | skill-paketi (oyun) | `.agents/skills/threejs-fundamentals/SKILL.md` ve 13 beceri klasörü |
| [jrouwe/joltphysics](https://github.com/jrouwe/joltphysics) | kütüphane | proje | C++17 rigid-body fizik ve çarpışma kütüphanesi; çok dil bağlayıcısı ve motor entegrasyonları. **Sınır:** C++17; MIT; sürüm upstream değil, sabit commit + SHA-256 ile pinlenir. | elle kurulum | HelloWorld derlenir · `Jolt` hedefi projede linklenir |
| [effekseer/Effekseer](https://github.com/effekseer/Effekseer) | araç / kütüphane | proje+makine | Parçacık efekti editörü ve çalışma zamanı kütüphaneleri. **Sınır:** MIT; editör masaüstü, runtime proje içi; platform matrisi geniş. | makine (editör) + kutuphane (runtime) | Editör açılır · runtime örnek sahnesi `.efkefc` efektini oynatır |
