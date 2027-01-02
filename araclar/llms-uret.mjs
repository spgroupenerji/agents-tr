import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEPO_URL = 'https://github.com/spgroupenerji/agents-tr';
const HAM_SURUM = (() => { try { const m = readFileSync(join(KOK, 'README.md'), 'utf8').match(/^version:\s*"(v\d{12})"/m); return m ? m[1] : 'main'; } catch { return 'main'; } })();
const HAM_KOK = 'https://raw.githubusercontent.com/spgroupenerji/agents-tr/' + HAM_SURUM;
const API_AGAC = 'https://api.github.com/repos/spgroupenerji/agents-tr/git/trees/main?recursive=1';
const PAGES_KOK = 'https://spgroupenerji.github.io/agents-tr';
const AYIRAC = '='.repeat(80);

// Tek dosya paketine girecek çekirdek kurulum belgeleri ve tarayıcı betikleri (sarmalayıcı bütün dosyalarını beraberinde taşır).
export const PAKET_DOSYALARI = [
  { yol: 'KURULUM.md', aciklama: 'Ajan gömme ve kurulum protokolü: agents-tr CLI manifest sözleşmesinin referansı' },
  { yol: 'README.md', aciklama: 'Repo girişi ve CLI komutları: init, sync, runtime, status, doctor, proje bölümü istemleri, 02 opsiyoneller, proje komutları' },
  { yol: 'platformlar.md', aciklama: 'Platform tespit ve hedef yol matrisi (referans taban)' },
  { yol: 'AGENTS-en.md', aciklama: 'Global kural dosyasına birebir yazılacak İngilizce anayasa' },
  { yol: '01-yuklenecekler/envanter.md', aciklama: 'Çekirdek araç envanteri ve doğrulama ölçütleri' },
  { yol: '02-opsiyoneller/envanter.md', aciklama: 'Opsiyonel paket envanteri: üç seçenekli kurulum kuralı ve doğrulama ölçütleri' },
  { yol: '01-yuklenecekler/bagimliliklar.md', aciklama: 'Kurulum bağımlılıkları ve platform başına kurulum komutları' },
  { yol: '01-yuklenecekler/arac-rolleri.md', aciklama: 'Tek sahip kuralları, bellek kuralları ve yüzey bütçesi' },
  { yol: '01-yuklenecekler/hafiza-politikasi.md', aciklama: 'Trail learnings karar katmanı ve hafıza kuralları' },
  { yol: 'araclar/tarayici/komut.mjs', aciklama: 'CLI komut çözümü, sarmalayıcı argümanları ve WMI/dışarı başlatma' },
  { yol: 'araclar/tarayici/disarida.mjs', aciklama: 'WMI ile başlatılan CLI daemonlarının ortam ve hedef çalıştırıcısı' },
  { yol: 'araclar/tarayici/cekirdek.mjs', aciklama: 'Denetçi çekirdeği: ayrılan Chrome\u0027u başlatır, bulur, kiralar, kapatır' },
  { yol: 'araclar/tarayici/tarayici.mjs', aciklama: 'Tarayıcı komut satırı: ac, kapat, durum, kisayol; ab ve cd CLI sarmalayıcıları' },
  { yol: 'araclar/tarayici/tarayici.ps1', aciklama: 'Windows giriş noktası (ince sarmalayıcı)' },
  { yol: 'araclar/tarayici/tarayici.sh', aciklama: 'macOS/Linux giriş noktası (ince sarmalayıcı)' },
  { yol: 'araclar/tarayici/tarayici.ornek.json', aciklama: 'Tek tarayıcı yapılandırma örneği (~/.agents/tarayici.json)' },
  { yol: 'araclar/yerel/yerel-araclar.mjs', aciklama: 'Yerel araç köprüsü MCP sunucusu: yerel_durum, ripwire, trail' },
  { yol: 'araclar/yerel/yerel-cekirdek.mjs', aciklama: 'Yerel araç çekirdeği: komut çözümü, doğrulama, kaba çıktı' },
  { yol: 'araclar/yerel/araclar.mjs', aciklama: 'Code-mode modülü: aynı işlevler betik içinde' },
  { yol: '01-yuklenecekler/arac-talimati.md', aciklama: 'Araç kullanım sırasının tek kaynağı: köprü talimatı (Türkçe) ve kural dosyası yönetilen bloku (İngilizce)' },
  { yol: 'araclar/mcp-tarifleri.mjs', aciklama: 'MCP sunucu tarifleri: komut çözümü, platform biçimleyicileri ve kanca tarifleri (tek tarife kaynağı → N ajan)' },
  { yol: 'araclar/kural-sozlesme.mjs', aciklama: 'Kural dosyası sözleşmesi: anayasa öneki ve yönetilen blokların tek ayrıştırıcısı' },
  { yol: 'araclar/ajan-yaz.mjs', aciklama: 'Ajan yapılandırması yazıcı: plan | uygula | kayit (MCP girdileri, kancalar, kural bloku, kurulum manifesti)' },
  { yol: 'araclar/temizle.mjs', aciklama: 'Kurulum atığı temizliği ve kaldırma listesi: temizle | kaldir' },
  { yol: 'araclar/kapanis-denetle.mjs', aciklama: 'Antigravity ve ZCode Stop kancası: son model raporunu §2.8 biçimine göre denetleyen kapanış denetçisi' },
  { yol: 'araclar/olcum.mjs', aciklama: 'Kullanım ölçümü: platform oturum kayıtlarından araç çağrısı, hata, bağlam ve token özeti' },
  { yol: 'araclar/serena-proje.mjs', aciklama: 'Serena proje yapılandırması yazıcısı: proje dillerini algılar, language_servers, sekiz excluded_tools, memories temizliği (idempotent)' },
  { yol: 'araclar/beceri-uyarla.mjs', aciklama: 'Kurulu tarayıcı/ripwire becerilerine agents-tr:uyarlama bloğunu ekleyen yönetilen uyarlama yazıcısı' },
  { yol: 'araclar/yerel/serena-sabitleri.mjs', aciklama: 'Serena sabitleri: dışlanan sekiz araç ve genişlik öncelikli proje dil algılama (projeDilTaramasi; kesilme bildirimli)' },
  { yol: 'araclar/surum.mjs', aciklama: 'Türkiye saatiyle vYYYYMMDDHHMM yayın damgası üreticisi' },
  { yol: 'araclar/cli.mjs', aciklama: 'agents-tr CLI orkestratörü: init (kalıcı klon + global kurulum + senkron), sync (araç/beceri + runtime + config + doğrulama), runtime, status, doctor, proje, geri-bildir' },
  { yol: 'araclar/cli-kopya.mjs', aciklama: 'CLI runtime kopya katmanı: kaynak eşlemesi, atomik kopya, hash ve yönetilen dosya manifesti' },
  { yol: 'araclar/cli-depo.mjs', aciklama: 'CLI kaynak katmanı: etiket çözümü, temiz klon, git fetch/checkout, npm link şim kurulumu' },
  { yol: 'araclar/cli-proje.mjs', aciklama: 'Proje bölümü komutu: bölüm kayıt defteri, katalog ve paketler üzerinden liste, plan, kur, durum, kaldir, temizle (--secim hepsi|hic|ad,ad; --lisans-onayi)' },
  { yol: 'araclar/proje-kur.mjs', aciklama: 'Proje katalog motoru: katalog kaydını çalıştırılabilir adımlarla kuran ve doğrulayan modül (komut yüzeyi agents-tr proje)' },
  { yol: 'araclar/skills-yukle.mjs', aciklama: 'Proje bölümü beceri paketi motoru: bölüm paketini ve seçilen becerileri projeye kopyalar (komut yüzeyi agents-tr proje)' },
  { yol: 'araclar/proje-kur/bolumler.json', aciklama: 'Proje bölümü kayıt defteri: numara, dizin, ad, paket, ek paketler, birlikteOlmaz ve son adımlar' },
  { yol: 'araclar/proje-kur/katalog.json', aciklama: 'Proje kataloğu: çalıştırılabilir kayıtlar ve dışlananlar' },
  { yol: 'araclar/kurulum-manifesti.json', aciklama: 'Global kurulum manifesti: npm, uv, release, beceri, tarayıcı ve opsiyonel satırların sürüm kaynağı' },
  { yol: 'araclar/kurulum.mjs', aciklama: 'Global kurulum adaptörü: plan, uygulama, sürüm çözümü, beceri kopyalama, tarayıcı ayarı ve kurulum-durum.json' },
  { yol: 'araclar/kurulum-arac.mjs', aciklama: 'Kurulum düşük seviyeli yardımcıları: süreç, ağ, SHA-256, arşiv çıkarma, git klonlama ve beceri kopyalama' }
];

// İndekste listelenecek ek repo dosyaları (tam paketi şişirmeden ham erişim için).
export const EK_HAM_DOSYALAR = [
  { yol: 'AGENTS-tr.md', aciklama: 'Anayasanın Türkçe kaynak metni' },
  { yol: '01-yuklenecekler/README.md', aciklama: 'Sürekli aktif çekirdek araç kataloğu (açıklamalı)' },
  { yol: '01-yuklenecekler/linkler.md', aciklama: 'Çekirdek araçların sade bağlantı listesi' },
  { yol: '01-yuklenecekler/telemetri.md', aciklama: 'Araç başına telemetri varsayılanı, kapatma anahtarı ve doğrulama tarihi' },
  { yol: '02-opsiyoneller/README.md', aciklama: 'Opsiyonel paket kataloğu: global kurulumda üç seçenek (açıklamalı)' },
  { yol: '02-opsiyoneller/linkler.md', aciklama: 'Opsiyonel paketlerin sade bağlantı listesi' },
  { yol: 'dokumantasyon/README.md', aciklama: 'Resmî platform ve araç dokümantasyonları (açıklamalı; insan referansı)' },
  { yol: 'dokumantasyon/linkler.md', aciklama: 'Resmî doküman bağlantı listesi (insan referansı)' },
  { yol: 'araclar/dogrula.mjs', aciklama: 'Damga, katalog, tag, TR/EN, yapı tablosu, llms ve ortam doğrulayıcısı' },
  { yol: 'araclar/llms-uret.mjs', aciklama: 'llms.txt, llms-full.txt ve GitHub Pages çıktısını üreten betik' },
  { yol: 'araclar/surum.mjs', aciklama: 'Yayın damgasını sabit Türkiye saatiyle üreten araç' },
  { yol: 'araclar/proje-kur/katalog.json', aciklama: 'Proje kataloğunun çalıştırılabilir kayıtları' },
  { yol: 'araclar/proje-kur/bolumler.json', aciklama: 'Proje bölümü kayıt defteri: numara, dizin, ad, bölüm paketi ve kurulum sonrası adımlar' },
  { yol: '04-cli-alt-ajanlar/README.md', aciklama: 'CLI alt ajanları: kurulu kodlama ajanı CLI\'lerine (agy, opencode, qodercli, cline) normal ajan olarak görev devri; tek betik (durum, calistir, kur, kaldir), tek cli-alt-ajan becerisi, isteğe bağlı salt okunur kip; opsiyonel paket, kendi kurulum promptuyla (kurulumda okunmaz; yalnız kullanıcı promptu yapıştırırsa ham erişim)' },
  { yol: '03-obsidian/README.md', aciklama: 'Obsidian ve ajan ikinci beyni proje kataloğu: beceri paketi, ikinci beyin okuma-yazma sözleşmesi, proje kancası, CLI bayrakları ve yönetilen kural (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '03-obsidian/linkler.md', aciklama: 'Obsidian becerileri bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '05-bagimsiz-ve-icerik-araclari/README.md', aciklama: 'Bağımsız ve içerik araçları proje kataloğu: seçimli kurulum, turkish-anti-ai-skill katalog kaydı ve bağımsız stüdyo/uygulama satırları (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '05-bagimsiz-ve-icerik-araclari/linkler.md', aciklama: 'Bağımsız ve içerik araçları bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '06-oyun-gelistirme/README.md', aciklama: 'Oyun geliştirme proje kataloğu (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '06-oyun-gelistirme/linkler.md', aciklama: 'Oyun geliştirme bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '07-tersine-muhendislik/README.md', aciklama: 'Tersine mühendislik proje kataloğu (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '07-tersine-muhendislik/linkler.md', aciklama: 'Tersine mühendislik bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '08-arayuz-tasarimi/README.md', aciklama: 'Arayüz tasarımı ve anti-slop denetim proje kataloğu (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '08-arayuz-tasarimi/linkler.md', aciklama: 'Arayüz tasarımı ve denetim bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '09-web-platform/README.md', aciklama: 'Web platformu proje kataloğu: modern-web-guidance ve emilkowalski/skills becerileri (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '09-web-platform/linkler.md', aciklama: 'Web platformu bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '10-programatik-video/README.md', aciklama: 'Kodla video üretimi ve seslendirme proje kataloğu (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '10-programatik-video/linkler.md', aciklama: 'Kodla video üretimi ve seslendirme bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '11-ucboyut-modelleme/README.md', aciklama: '3B modelleme ve düzenleme proje kataloğu: sculta, mcp-for-blender ve humanoit (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '11-ucboyut-modelleme/linkler.md', aciklama: '3B modelleme bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '12-seo-geo/README.md', aciklama: 'SEO/GEO ve web araştırma proje kataloğu: hedef, kritik sınır ve doğrulama (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '12-seo-geo/linkler.md', aciklama: 'SEO/GEO ve web araştırma bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '13-mobil-uygulama/README.md', aciklama: 'Mobil uygulama geliştirme proje kataloğu: cihaz kontrolü ve E2E test araçları, mobil geliştirme beceri paketleri (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '13-mobil-uygulama/linkler.md', aciklama: 'Mobil uygulama proje bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '14-mobil-magaza-uyum/README.md', aciklama: 'Mobil mağaza uyum ve yayın proje kataloğu: mağaza inceleme uyum becerileri, güvenlik taraması, veri güvenliği ve yayın provası araçları (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '14-mobil-magaza-uyum/linkler.md', aciklama: 'Mobil mağaza uyum ve yayın proje bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '15-hareket-ve-gorsel-efekt/README.md', aciklama: 'Hareket ve görsel efekt proje kataloğu: motion ve canvas-ui (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '15-hareket-ve-gorsel-efekt/linkler.md', aciklama: 'Hareket ve görsel efekt bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '16-ucboyut-web-ve-simulasyon/README.md', aciklama: '3B web ve simülasyon proje kataloğu: img2threejs, teardown ve cpp-3d-styles (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: '16-ucboyut-web-ve-simulasyon/linkler.md', aciklama: '3B web ve simülasyon bağlantı listesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: 'araclar/proje-kur/PROJE-KURULUM.md', aciklama: 'Proje kurulum sözleşmesi (kurulumda okunmaz; yalnız kullanıcı bölüm linki verirse ham erişim)' },
  { yol: 'araclar/link-saglik.mjs', aciklama: 'Katalog bağlantılarının sağlığını denetleyen araç' },
  { yol: 'araclar/eval/olc.mjs', aciklama: 'Davranışsal eval görevlerini çalıştıran ve ölçen betik' }
];

for (const ad of readdirSync(join(KOK, 'araclar', 'proje-kur', 'paketler')).filter((x) => x.endsWith('.json')).sort()) {
  PAKET_DOSYALARI.push({ yol: 'araclar/proje-kur/paketler/' + ad, aciklama: 'Proje bölüm paketi manifesti: ' + ad });
}
for (const ad of readdirSync(join(KOK, 'araclar', 'proje-kur', 'sablonlar')).sort()) {
  PAKET_DOSYALARI.push({ yol: 'araclar/proje-kur/sablonlar/' + ad, aciklama: 'Proje kurulum şablonu: ' + ad });
}

// Kapsam dışı referans havuzları: yalnız llms.txt dizini ve GitHub Pages insan erişimi için yayınlanır; kurulum paketine (llms-full.txt) girmez.
export const SITE_EK_DOSYALAR = [
  { yol: 'denenecekler/README.md', aciklama: 'Denenmemiş araç ve kaynak havuzu (insan referansı; kurulumda okunmaz)' },
  { yol: 'denenecekler/linkler.md', aciklama: 'Denenmemişlerin sade bağlantı listesi (insan referansı; kurulumda okunmaz)' },
  { yol: 'alternatifler/README.md', aciklama: 'Alternatif araç havuzu (insan referansı; kurulumda okunmaz)' },
  { yol: 'alternatifler/linkler.md', aciklama: 'Alternatiflerin sade bağlantı listesi (insan referansı; kurulumda okunmaz)' }
];

// Bağlayıcı repo sınırlarının özeti: llms.txt ve site sayfası buradan okur, ayrıntılı biçimi KURULUM.md §0 taşır.
export const SINIRLAR = [
  'Güncel kararlı sürüm: her araç kurulum anında resmî kayıt defterinden çözülen en güncel kararlı sürümle kurulur, çözülen sürüm komuta yazılır; yüzen `@latest`, sürümsüz `npx -y` / `uvx` / `git+` yok. Telemetri, kullanım istatistiği ve güncelleme denetimi kapalı. MCP `command` değerleri mutlak yol.',
  'Tarayıcı katmanı çift vitesli CLI yapısıdır: günlük iş `tarayici.mjs ab` (agent-browser CLI), derin teşhis `tarayici.mjs cd` (chrome-devtools CLI + beceriler); chrome-devtools MCP kaydı yoktur. Yalnız kullanıcının ayırdığı Chrome ve o Chrome\u0027un kendi profili kullanılır, kişisel Chrome\u0027a dokunulmaz. Tarayıcıyı yalnız `tarayici.mjs` başlatır; sarmalayıcılar aynı ayrılmış Chrome\u0027a CDP ile bağlanır (tarayıcı ilk araç çağrısında açılır). Varsayılan tek paylaşımlı örnek; ayrı örnek için `ac --ayri --sahib <ajan>`.',
  '`Trail-Code` ana kod aracıdır: ayrı `trail mcp` girdisi kurulmaz; tüm platformlarda `yerel-araclar` köprüsündeki tek `trail` aracı (sıcak süreç içi grafik + otomatik CLI yedek; `oku`, `not`, `kontrol`, `harita`, `ara`, `hepsi`, `sembol`, `cagri` eylemleri ve `dizin` parametresi destekli) çalışır; tüm `trail` komutları `DO_NOT_TRACK=1` ile koşar, `trail blast` yok.',
  'Yerel araç köprüsü üç araçtır (`yerel_durum`, `ripwire`, `trail`); araç sırası her platformda kural dosyasındaki tek statik blokla taşınır (`agents-tr:tools`, İngilizce; kaynağı `01-yuklenecekler/arac-talimati.md`); ZCode ve Antigravity\u0027de SessionStart `--talimat` kancası yalnız oturuma özgü hazırlık kanıtı ve ≤2 KB aktif öğrenme özetini ekler, araç sırasını yinelemez; alt ajanlar kancayı almadığı için statik blok zorunludur.',
  '`ripwire` CLI + 16 kullanıcı becerisi (`~/.agents/skills/ripwire-*`; Windows\u0027ta `--hook` yok); `context-mode` desteklenen platformda resmî hook\u0027larla (ZCode pilotu: `hook.mjs`, dört olay) büyük araç çıktısını yönlendirir, desteklenmeyen platformda yalnız `server` alt komutu (Antigravity\u0027de `--agent gemini`, DSH/Qoder\u0027de `--agent codex`).',
  'Her araç kendi upstream\u0027inin önerdiği kurulumla kurulur; otomatik kurucular yalnız etkin platformu hedefleyen bayrakla çalışır; beceri tek dizine kurulur; MCP girdileri, kancalar ve kural bloku `araclar/mcp-tarifleri.mjs` tarifleriyle `araclar/ajan-yaz.mjs` yazıcısından yazılır; global kural dosyası `AGENTS-en.md` baytlarıyla başlar, ardından yönetilen bloklar (`agents-tr:tools`, `fastsh`) ve korunabilen kullanıcı metni bulunur.',
  '`01-yuklenecekler/` çekirdek MCP sunucuları (`context7`, `yerel-araclar`, `serena`, `context-mode`; Windows\u0027ta `fastsh`) ve çekirdek beceriler (`~/.agents/skills/`) bütün kurulu platformlarda sürekli aktiftir. `02-opsiyoneller/envanter.md` satırları (OfficeCLI, docling-mcp, spgroupenerji/skills, poline, obsidian-skills) kurulum planında tek soruda üç seçenekle sunulur: hepsini kur / hiçbirini kurma / seçimli kur; seçilen satır çekirdek gibi global kurulur (MCP/CLI/beceri sürekli etkin; kütüphane genel npm paketi olarak doğrulanır), seçilmeyen hiç kurulmaz; seçim yoksa varsayılan hiçbiridir. Kurulum ve güncelleme yalnız `01-yuklenecekler/` çekirdeği ile `02-opsiyoneller/` seçimi içindir.',
  'Plan → onay → uygula: onay alınmadan hiçbir dosyaya yazılmaz; silme yalnız plana yazılan ve `denenecekler/` + `alternatifler/` `linkler.md` ad listeleriyle eşleşen öğelere, envanter dışı kayıtlara ve kullanıcı isterse kapsam dışı bırakılan eski `02` MCP girdilerine yapılır.',
  'Numaralı proje dizinleri (`03`, `05`–`16`), `denenecekler/` ve `alternatifler/` kurulum/güncelleme kapsamı dışındadır: ajan bu dizinlere bakmaz, açmaz, okumaz ve kurmaz (proje dizinleri kullanıcı içindir; yalnızca kullanıcı bir bölümün linkini seçip ayrıca komut verirse yalnız o bölümün araçları projeye kurulur; inceleme listeleri yalnız silme eşleşmesinde `linkler.md` ad listesi için okunur). `dokumantasyon/` resmî doküman bağlantı kütüphanesidir: kurulmaz, taranmaz; kurulumda yalnız ajanın kendi kurulum becerisi yetmediğinde ilgili resmî doküman bağlantısını bulmak için okunur. `04-cli-alt-ajanlar/` opsiyonel pakettir: yalnız kullanıcı kendi kurulum promptunu yapıştırınca kurulur. "doğrulanmalı" satırları kurulmaz.',
  'Kurulum önkoşulları Aşama −1\u0027de denetlenir: Node.js ≥ 22.13 (context-mode hook\u0027ları için 24.15), Python 3, git, uv ve ayrılmış Chrome; platform komutları `01-yuklenecekler/bagimliliklar.md`.'
];

const lf = (metin) => metin.replace(/\r\n/g, '\n');
const dosyaOku = (goreli) => lf(readFileSync(join(KOK, goreli), 'utf8'));

function surumCikar(metin) {
  const m = metin.match(/^version:\s*"(v\d{12})"/m);
  return m ? m[1] : 'bilinmiyor';
}

function htmlKacis(metin) {
  return metin.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Arama indeksi olmadan her ortamın okuyabileceği llms.txt ve llms-full.txt metinlerini tek kaynaktan üretir.
export function icerikleriUret() {
  const readme = dosyaOku('README.md');
  const kurulum = dosyaOku('KURULUM.md');
  const enAnayasa = dosyaOku('AGENTS-en.md');

  const llmsSatirlar = [
    '# spgroupenerji/agents-tr',
    '',
    '> SP GROUP ajan anayasası ve kurulum protokolü. Arama motoru indeksi olmadan tam erişim sağlayan doğrudan ham dosya ve tek-paket indeksi.',
    '',
    '## Ajan Erişim ve Kurulum İlkesi',
    '',
    '- Terminal/Git erişimin varsa arama aracına başvurmadan repoyu geçici dizine etiketli sığ klonla (`git clone --depth 1 --branch <damga> <repo> <dizin>`) ve yerel `KURULUM.md` dosyasını uygula. Kullanıcı sürüm vermediyse uzak repodaki en yeni `vYYYYMMDDHHMM` etiketini `git ls-remote --tags <repo>` ile çöz; hareketli `main` dalı kurulum kaynağı değildir.',
    '- Yalnız HTTP/URL erişimin varsa arama motorunda alt sayfa arama; doğrudan `llms-full.txt` ya da aşağıdaki ham bağlantılardan oku.',
    '- Kullanıcı açıkça "tüm kurulu ajanlar için kur" demedikçe yalnız kendi çalıştığın platformu kur/güncelle. Kurulum yöntemi platformunun güncel becerisine ve resmî dokümanına göre esnektir; aşağıdaki repo sınırları bağlayıcıdır.',
    '- **Plan → onay → uygula:** önce planı çıkar (kurulacak satırlar, yazılacak/silinecek dosyalar, komutlar); kullanıcı açıkça "onaysız kur" demedikçe onay alınmadan hiçbir dosyaya yazma.',
    '',
    '## Bağlayıcı Repo Sınırları',
    '',
    ...SINIRLAR.map((s) => '- ' + s),
    '',
    '## Tek Dosya Paketi ve Ağaç API',
    '',
    '- [llms-full.txt (ham)](' + HAM_KOK + '/llms-full.txt): Çekirdek kurulum belgelerinin ve tarayıcı betiklerinin tek dosyada birleştirilmiş tam metni',
    '- [llms-full.txt (Pages)](' + PAGES_KOK + '/llms-full.txt): GitHub Pages üzerindeki aynı birleşik paket',
    '- [GitHub Ağaç API](' + API_AGAC + '): Repodaki tüm dosya yollarının güncel JSON listesi',
    '',
    '## Çekirdek Kurulum Belgeleri ve Tarayıcı Betikleri (Ham Metin)',
    '',
    ...PAKET_DOSYALARI.map((d) => '- [' + d.yol + '](' + HAM_KOK + '/' + d.yol + '): ' + d.aciklama),
    '',
    '## Türkçe Kaynak ve Yardımcı Araçlar (Ham Metin)',
    '',
    ...EK_HAM_DOSYALAR.map((d) => '- [' + d.yol + '](' + HAM_KOK + '/' + d.yol + '): ' + d.aciklama),
    '',
    '## Kapsam Dışı Havuzlar',
    '',
    '- `02-opsiyoneller/` bölümü çekirdek dışındaki tek global okuma alanıdır: satırları kurulum planında tek soruda hepsini kur / hiçbirini kurma / seçimli kur seçenekleriyle sunulur; seçilenler kurulur, seçilmeyenler kurulmaz.',
    '- `03`, `05`–`16` proje katalogları kullanıcı içindir: ajan repoyu kurarken veya güncellerken bu dizinlere bakmaz, açmaz, okumaz ve kurmaz; yalnızca kullanıcı bir bölümün linkini seçip ayrıca komut verdiğinde yalnız o bölümün araçlarını projeye kurar.',
    '- `denenecekler/` ve `alternatifler/` referans havuzlarıdır; kurulum ve güncellemede açılmaz/okunmaz ve kurulmaz (yalnız silme eşleşmesi için `linkler.md` ad listeleri okunur). `dokumantasyon/` resmî doküman bağlantı kütüphanesidir: kurulmaz, taranmaz; kurulumda yalnız ajanın kendi kurulum becerisi yetmediğinde ilgili resmî doküman bağlantısını bulmak için okunur.',
    ''
  ];

  const paketParcalari = [
    '# spgroupenerji/agents-tr — Tam Kurulum Paketi (llms-full.txt)',
    '',
    'Kaynak Repo: ' + DEPO_URL,
    'Ham Kök: ' + HAM_KOK,
    'Sürümler: KURULUM=' + surumCikar(kurulum) + ' | AGENTS-en=' + surumCikar(enAnayasa) + ' | README=' + surumCikar(readme),
    'İlke: Varsayılan olarak yalnız çalışılan aktif platform kurulur. Kurulum üç adımlıdır: plan çıkar, onay al, uygula. Kurulum mekaniği platformunun güncel becerisine ve resmî belgesine göre esnektir; aşağıdaki repo sınırları bağlayıcıdır.',
    ...SINIRLAR.map((s) => '- ' + s),
    'Kapsam Dışı: Kurulum ve güncelleme yalnız 01-yuklenecekler/ çekirdeği ile 02-opsiyoneller/ seçimi içindir. Numaralı proje dizinleri (kullanıcı içindir; yalnız kullanıcı bir bölümün linkini seçip açıkça komut verirse yalnız o bölüm projeye kurulur), denenecekler/ ve alternatifler/ kurulumda okunmaz ve kurulmaz; dokumantasyon/ kurulmaz, yalnız resmî doküman bağlantısı bulmak için başvurulur; 04-cli-alt-ajanlar/ yalnız kendi kurulum promptuyla kurulur.',
    ''
  ];

  for (const d of PAKET_DOSYALARI) {
    paketParcalari.push(AYIRAC, 'DOSYA: ' + d.yol, 'RAW: ' + HAM_KOK + '/' + d.yol, AYIRAC, dosyaOku(d.yol).replace(/\n+$/, ''), '');
  }

  return { llmsTxt: llmsSatirlar.join('\n'), llmsFullTxt: paketParcalari.join('\n') };
}

function siteHtmlUret() {
  const readme = dosyaOku('README.md');
  const kurulum = dosyaOku('KURULUM.md');
  const enAnayasa = dosyaOku('AGENTS-en.md');
  const satir = (baslik, dizi) =>
    '  <h2>' + htmlKacis(baslik) + '</h2>\n  <table><thead><tr><th>Dosya</th><th>Kapsam</th><th>Erişim</th></tr></thead><tbody>\n        ' +
    dizi.map((d) => '<tr><td><code>' + htmlKacis(d.yol) + '</code></td><td>' + htmlKacis(d.aciklama) + '</td><td><a href="./' + htmlKacis(d.yol) + '">Pages</a> · <a href="' + HAM_KOK + '/' + htmlKacis(d.yol) + '">Raw</a></td></tr>').join('\n        ') +
    '\n  </tbody></table>';

  return [
    '<!doctype html>',
    '<html lang="tr">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>SP GROUP Ajan Anayasası (agents-tr)</title>',
    '  <meta name="description" content="SP GROUP ajan anayasası, kurulum protokolü, llms.txt ve llms-full.txt erişim kapısı.">',
    '  <style>',
    '    :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; line-height: 1.55; }',
    '    body { max-width: 960px; margin: 2rem auto; padding: 0 1rem; }',
    '    pre, code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 0.92em; }',
    '    pre { padding: 1rem; overflow-x: auto; border: 1px solid #8884; border-radius: 6px; }',
    '    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }',
    '    th, td { text-align: left; padding: 0.5rem; border-bottom: 1px solid #8884; }',
    '    .kart { padding: 1rem; border: 1px solid #8884; border-radius: 6px; margin: 1rem 0; }',
    '  </style>',
    '</head>',
    '<body>',
    '  <h1>SP GROUP Ajan Anayasası (<code>agents-tr</code>)</h1>',
    '  <p>Sürümler: <code>KURULUM ' + htmlKacis(surumCikar(kurulum)) + '</code> · <code>AGENTS-en ' + htmlKacis(surumCikar(enAnayasa)) + '</code> · <code>README ' + htmlKacis(surumCikar(readme)) + '</code></p>',
    '  <div class="kart">',
    '    <h2>Arama İndeksi Olmadan Doğrudan Erişim</h2>',
    '    <ul>',
    '      <li><strong>Tek dosya kurulum paketi:</strong> <a href="./llms-full.txt">llms-full.txt (Pages)</a> · <a href="' + HAM_KOK + '/llms-full.txt">llms-full.txt (Raw)</a></li>',
    '      <li><strong>Ajan dizin dosyası:</strong> <a href="./llms.txt">llms.txt (Pages)</a> · <a href="' + HAM_KOK + '/llms.txt">llms.txt (Raw)</a></li>',
    '      <li><strong>Terminal / Git klonu:</strong> <code>git clone --depth 1 --branch &lt;vYYYYMMDDHHMM&gt; ' + DEPO_URL + '</code></li>',
    '      <li><strong>GitHub Ağaç API:</strong> <a href="' + API_AGAC + '">' + API_AGAC + '</a></li>',
    '    </ul>',
    '  </div>',
    '  <div class="kart">',
    '    <h2>Kurulum İlkesi: Esnek Yöntem, Bağlayıcı Sınırlar</h2>',
    '    <p>Kurulum üç adımlıdır: <strong>plan çıkar → onay al → uygula</strong>. Kodlama ajanları her aracı kendi platformunun güncel kurulum becerisi ve resmî dokümantasyonu uyarınca kurar; aşağıdaki repo sınırları atlanamaz.</p>',
    '    <ul>',
    ...SINIRLAR.map((s) => '      <li>' + htmlKacis(s.replace(/`/g, '')).replace(/([\w@./-]+@[\w.-]+|@[\w.-]+|[\w.-]+\.(?:mjs|ps1|sh|json|md))/g, '<code>$1</code>') + '</li>'),
    '    </ul>',
    '  </div>',
    satir('Çekirdek Kurulum Belgeleri ve Tarayıcı Betikleri', PAKET_DOSYALARI),
    satir('Türkçe Kaynak ve Yardımcı Araçlar', EK_HAM_DOSYALAR),
    satir('Kapsam Dışı Referans Havuzları (Kurulum Dışı)', SITE_EK_DOSYALAR),
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

export function siteUret(hedefDizin) {
  if (!hedefDizin || typeof hedefDizin !== 'string') throw new Error('site hedef dizini gerekli');
  const hedef = resolve(hedefDizin);
  const yasak = [resolve(KOK), resolve(dirname(KOK)), resolve(homedir()), resolve(dirname(process.execPath))];
  if (yasak.includes(hedef) || hedef === resolve(hedef, '..')) throw new Error('site hedefi güvenli değil: ' + hedef);
  const isaret = join(hedef, '.agents-tr-site');
  if (existsSync(hedef)) {
    let ogeler = [];
    try { ogeler = readdirSync(hedef); } catch { throw new Error('site hedefi okunamadı: ' + hedef); }
    if (ogeler.length && !existsSync(isaret)) throw new Error('site hedefi mevcut ve site çıktısına ait değil: ' + hedef);
  }
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  rmSync(hedef, { recursive: true, force: true });
  mkdirSync(hedef, { recursive: true });
  writeFileSync(isaret, 'agents-tr-site\\n', 'utf8');
  writeFileSync(join(hedef, 'llms.txt'), llmsTxt, 'utf8');
  writeFileSync(join(hedef, 'llms-full.txt'), llmsFullTxt, 'utf8');
  writeFileSync(join(hedef, 'index.html'), siteHtmlUret(), 'utf8');
  writeFileSync(join(hedef, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + PAGES_KOK + '/sitemap.xml\n', 'utf8');

  const tumDosyalar = [...PAKET_DOSYALARI, ...EK_HAM_DOSYALAR, ...SITE_EK_DOSYALAR];
  for (const d of tumDosyalar) {
    mkdirSync(dirname(join(hedef, d.yol)), { recursive: true });
    writeFileSync(join(hedef, d.yol), dosyaOku(d.yol), 'utf8');
  }
  const urller = [PAGES_KOK + '/', PAGES_KOK + '/llms.txt', PAGES_KOK + '/llms-full.txt', ...tumDosyalar.map((d) => PAGES_KOK + '/' + d.yol)];
  writeFileSync(join(hedef, 'sitemap.xml'), ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urller.map((u) => '  <url><loc>' + htmlKacis(u) + '</loc></url>'), '</urlset>', ''].join('\n'), 'utf8');
  console.log('Site üretildi: ' + hedefDizin + ' (' + (tumDosyalar.length + 5) + ' dosya)');
}

function calistir() {
  const args = process.argv.slice(2);
  const siteIdx = args.indexOf('--site');
  if (siteIdx >= 0) {
    siteUret(args[siteIdx + 1] || join(KOK, '_site'));
    return;
  }
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  const llmsYol = join(KOK, 'llms.txt');
  const fullYol = join(KOK, 'llms-full.txt');

  if (args.includes('--denetle')) {
    const sorunlar = [];
    if (!existsSync(llmsYol) || lf(readFileSync(llmsYol, 'utf8')) !== llmsTxt) sorunlar.push('llms.txt güncel değil');
    if (!existsSync(fullYol) || lf(readFileSync(fullYol, 'utf8')) !== llmsFullTxt) sorunlar.push('llms-full.txt güncel değil');
    if (sorunlar.length) {
      console.error('llms doğrulaması başarısız: ' + sorunlar.join('; ') + ' (node araclar/llms-uret.mjs çalıştırın)');
      process.exit(1);
    }
    console.log('llms doğrulaması geçti (' + Buffer.byteLength(llmsFullTxt, 'utf8') + ' B)');
    return;
  }
  writeFileSync(llmsYol, llmsTxt, 'utf8');
  writeFileSync(fullYol, llmsFullTxt, 'utf8');
  console.log('Üretildi: llms.txt (' + Buffer.byteLength(llmsTxt, 'utf8') + ' B), llms-full.txt (' + Buffer.byteLength(llmsFullTxt, 'utf8') + ' B)');
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  calistir();
}
