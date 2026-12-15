---
description: "Oyun geliştirme beceri paketleri proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612150435"
---

# 03. Oyun Geliştirme

> **Bu bölümü projeye kur (kopyala-yapıştır):** [README.md](../README.md#03-oyun-geliştirme) "03 Oyun geliştirme" bloğunu olduğu gibi yapıştır; blok bölüm bağlantısını, katalog/paket/dışlanan sırasını ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · ham liste: https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/03-oyun-gelistirme/linkler.md · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | skill | proje | 77 oyun geliştirme becerisi ve `gamedev-router` (Godot, Unity, Unreal, Ebitengine, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame, Roblox). **Sınır:** Apache-2.0; motor becerileri; `godot-export` → `godot-export-game`. | skill-paketi (oyun) | `.agents/skills/gamedev-router/SKILL.md` ve motor becerileri görünür |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | skill | proje | Three.js ve React Three Fiber için 13 güncel API becerisi. **Sınır:** MIT; Node (örnekler). | skill-paketi (oyun) | `.agents/skills/threejs-fundamentals/SKILL.md` ve 13 beceri klasörü |
| [jrouwe/joltphysics](https://github.com/jrouwe/joltphysics) | kütüphane | proje | C++17 rigid-body fizik ve çarpışma kütüphanesi; çok dil bağlayıcısı ve motor entegrasyonları. **Sınır:** C++17; MIT; sürüm upstream değil, sabit commit + SHA-256 ile pinlenir. | elle kurulum | HelloWorld derlenir · `Jolt` hedefi projede linklenir |
| [effekseer/Effekseer](https://github.com/effekseer/Effekseer) | araç / kütüphane | proje+makine | Parçacık efekti editörü ve çalışma zamanı kütüphaneleri. **Sınır:** MIT; editör masaüstü, runtime proje içi; platform matrisi geniş. | makine (editör) + kutuphane (runtime) | Editör açılır · runtime örnek sahnesi `.efkefc` efektini oynatır |
