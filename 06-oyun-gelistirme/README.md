---
description: "Oyun geliştirme beceri paketleri proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202701020234"
---

# 06. Oyun Geliştirme

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0514) tek proje istemine bölüm numarası `06` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | skill | proje | 82 oyun geliştirme becerisi + `router` (12 motor: Godot, Unity, Unreal, Ebitengine, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame, Roblox); `game-loop` oyun döngüsü. **Sınır:** Apache-2.0 (atıf ve lisans bildirimi); çekirdek `oyun`, motor grupları `oyun-godot`, `oyun-unity`, `oyun-unreal`, `oyun-web`, `oyun-diger`, teknikler `oyun-ekstra` paketlerindedir; `godot-export` → `godot-export-game`. | skill-paketi (oyun) | `.agents/skills/router/SKILL.md` ve `game-loop` görünür |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | skill | proje | Three.js r188 ve React Three Fiber için 18 güncel API becerisi. **Sınır:** MIT; Node (örnekler); `oyun-web` paketindedir. | skill-paketi (oyun-web) | `.agents/skills/threejs-fundamentals/SKILL.md` ve 18 beceri klasörü |
| [jrouwe/joltphysics](https://github.com/jrouwe/joltphysics) | kütüphane | proje | C++17 rigid-body fizik ve çarpışma kütüphanesi; çok dil bağlayıcısı ve motor entegrasyonları. **Sınır:** C++17; MIT; sürüm upstream değil, sabit commit + SHA-256 ile pinlenir. | elle kurulum | HelloWorld derlenir · `Jolt` hedefi projede linklenir |
| [effekseer/Effekseer](https://github.com/effekseer/Effekseer) | araç / kütüphane | proje+makine | Parçacık efekti editörü ve çalışma zamanı kütüphaneleri. **Sınır:** MIT; editör masaüstü, runtime proje içi; platform matrisi geniş. | makine (editör) + kutuphane (runtime) | Editör açılır · runtime örnek sahnesi `.efkefc` efektini oynatır |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | kütüphane | proje | C++ mesh optimizasyonu: LOD üretimi, sıkıştırma ve vertex cache iyileştirmesi. **Sınır:** C++ (tek başlık + kaynak); MIT; sürüm upstream değil, sabit commit + SHA-256 ile pinlenir. | elle kurulum | `gltfpack` örneği derlenir · `meshoptimizer` hedefi projede linklenir |
| [RodZill4/material-maker](https://github.com/RodZill4/material-maker) | araç | makine | Prosedürel PBR doku ve 3D boyama editörü (Godot tabanlı masaüstü uygulama). **Sınır:** MIT; masaüstü; proje bağımlılığı yazmaz. | makine (editör) | Editör açılır · doku dışa aktarılır |
