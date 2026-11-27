import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEPO_URL = 'https://github.com/spgroupenerji/agents-tr';
const HAM_KOK = 'https://raw.githubusercontent.com/spgroupenerji/agents-tr/main';
const API_AGAC = 'https://api.github.com/repos/spgroupenerji/agents-tr/git/trees/main?recursive=1';
const PAGES_KOK = 'https://spgroupenerji.github.io/agents-tr';
const AYIRAC = '='.repeat(80);

// Tek dosya paketine girecek çekirdek kurulum belgeleri ve tarayıcı sarmalayıcısı
export const PAKET_DOSYALARI = [
  { yol: 'README.md', aciklama: 'Depo girişi, katalog, doğrudan erişim ve kurulum özeti' },
  { yol: 'KURULUM.md', aciklama: 'Ajan gömme ve kurulum protokolü ile hazır prompt' },
  { yol: 'platformlar.md', aciklama: 'Platform tespit ve hedef yol matrisi (referans taban)' },
  { yol: 'AGENTS-en.md', aciklama: 'Global kural dosyasına birebir yazılacak İngilizce anayasa' },
  { yol: '01-yuklenecekler/envanter.md', aciklama: 'Zorunlu yüklenen araç envanteri, istisnalar ve doğrulama ölçütleri' },
  { yol: '01-yuklenecekler/arac-rolleri.md', aciklama: 'Tek sahip kuralları, kaynak bütçesi ve 180 araç sınırı' },
  { yol: '01-yuklenecekler/hafiza-politikasi.md', aciklama: 'Epizodik (claude-mem) ve semantik (docs/kararlar) hafıza kuralları' },
  { yol: '02-dokumantasyon/linkler.md', aciklama: 'Platform resmî dokümantasyon bağlantı listesi' },
  { yol: 'araclar/tarayici/sarmala.mjs', aciklama: 'Chrome DevTools MCP zorunlu tarayıcı sarmalayıcısı' },
  { yol: 'araclar/tarayici/tarayici.ornek.json', aciklama: 'Tek tarayıcı yapılandırma örneği (~/.agents/tarayici.json)' }
];

// İndekste listelenecek ek depo dosyaları (tam paketi şişirmeden ham erişim için)
export const EK_HAM_DOSYALAR = [
  { yol: 'AGENTS-tr.md', aciklama: 'Anayasanın Türkçe kaynak metni' },
  { yol: '01-yuklenecekler/README.md', aciklama: 'Zorunlu yüklenen araç kataloğu (açıklamalı)' },
  { yol: '01-yuklenecekler/linkler.md', aciklama: 'Zorunlu araçların sade bağlantı listesi' },
  { yol: '02-dokumantasyon/README.md', aciklama: 'Resmî platform dokümantasyonları (açıklamalı)' },
  { yol: 'araclar/dogrula.mjs', aciklama: 'Damga, katalog, tag, TR/EN ve llms tutarlılık doğrulayıcısı' },
  { yol: 'araclar/karar.mjs', aciklama: 'Depo içi semantik karar kaydı ve denetim aracı' },
  { yol: 'araclar/hafiza-bakim.mjs', aciklama: 'claude-mem saklama ve bakım raporu aracı' },
  { yol: 'araclar/tarayici/tarayici.ps1', aciklama: 'Windows alan sınırlı tarayıcı başlatıcı ve port doğrulayıcı' },
  { yol: 'araclar/tarayici/tarayici.mjs', aciklama: 'Unix/macOS alan sınırlı tarayıcı başlatıcı ve port doğrulayıcı' },
  { yol: 'araclar/tarayici/tarayici.sh', aciklama: 'Unix/macOS tarayıcı kabuk giriş noktası' }
];

const lf = (metin) => metin.replace(/\r\n/g, '\n');

const dosyaOku = (goreli) => lf(readFileSync(join(KOK, goreli), 'utf8'));

function surumCikar(metin) {
  const m = metin.match(/^version:\s*"(v\d{12})"/m);
  return m ? m[1] : 'bilinmiyor';
}

function htmlKacis(metin) {
  return metin
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hazirPromptCikar(kurulumMetni) {
  const bolum = kurulumMetni.match(/## 9\. Hazır Prompt[\s\S]*?```text\n([\s\S]*?)\n```/);
  return bolum ? bolum[1].trim() : '';
}

// Arama indeksi olmadan her ortamin okuyabilecegi llms.txt ve llms-full.txt metinlerini uretir
export function icerikleriUret() {
  const readme = dosyaOku('README.md');
  const kurulum = dosyaOku('KURULUM.md');
  const enAnayasa = dosyaOku('AGENTS-en.md');

  const llmsSatirlar = [
    '# spgroupenerji/agents-tr',
    '',
    '> SP GROUP ajan anayasası ve esnek global kurulum protokolü. Arama motoru indeksi olmadan tam erişim sağlayan doğrudan ham dosya ve tek-paket indeksi.',
    '',
    '## Ajan Erişim ve Kurulum İlkesi',
    '',
    '- Terminal/Git erişimin varsa arama aracına başvurmadan geçici dizine klonla: `git clone --depth 1 ' + DEPO_URL + '` ve yerel `KURULUM.md` dosyasını uygula.',
    '- Yalnız HTTP/URL erişimin varsa arama motorunda alt sayfa arama; doğrudan `llms-full.txt` veya aşağıdaki `raw.githubusercontent.com` bağlantılarını oku.',
    '- **Platform kapsamı ve esnek kurulum, bağlayıcı sınırlar:** Kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" demedikçe yalnız **kendi çalıştığın platform** için kur/güncelle; çoklu kurulum istendiyse önce PC\'de gerçekten kurulu olan platformları doğrula ve yalnız kurulu olanlara kur (ör. Claude Code kurulu değilse `.claude/` veya Claude kurulumu yapma). Her aracı ve kural dosyasını kendi platformunun güncel kurulum becerisi (`skill`), yetmezse güncel resmî dokümantasyonu (`02-dokumantasyon/`) uyarınca platformuna en uygun şekilde kur/güncelle. Ancak depodaki özelleştirilmiş sınırları asla atlama: Chrome DevTools `araclar/tarayici/sarmala.mjs` ince sarmalayıcısı ile `~/.agents/tarayici.json` üzerinden tüm platformlarda **varsayılan açık** (tarayıcı ilk araç çağrısında tembel açılır), `jev-ultrafast` destekleyici güç olarak `--with-executables-from browser-harness` ile kurulur ve yalnız `BU_CDP_URL` üzerinden izin verilen tarayıcıya bağlanır (`browser-harness-mcp` kurulmaz), `context-mode` hook yasağı, `trace serve-http` kapalı kalması, `ripwire` MCP kurulmaması, görev araçlarının (`rea`, `blender`, `mcp-gsc`, `geo-mcp`) varsayılan kapalı tutulması, `<= 180` araç yüzeyi sınırı, tek sahip/tek daemon kuralı, `AGENTS-en.md` birebir kopya ve `03-denenecekler/` + `04-alternatifler/` dışlaması zorunludur.',
    '',
    '## Tek Dosya Paketi ve Ağaç API',
    '',
    '- [llms-full.txt (ham)](' + HAM_KOK + '/llms-full.txt): Çekirdek kurulum belgelerinin ve tarayıcı sarmalayıcısının tek dosyada birleştirilmiş tam metni',
    '- [llms-full.txt (Pages)](' + PAGES_KOK + '/llms-full.txt): GitHub Pages üzerindeki aynı birleşik paket',
    '- [GitHub Ağaç API](' + API_AGAC + '): Depodaki tüm dosya yollarının güncel JSON listesi',
    '',
    '## Çekirdek Kurulum Belgeleri (Ham Metin)',
    '',
    ...PAKET_DOSYALARI.map((d) => '- [' + d.yol + '](' + HAM_KOK + '/' + d.yol + '): ' + d.aciklama),
    '',
    '## Türkçe Kaynak ve Yardımcı Araçlar (Ham Metin)',
    '',
    ...EK_HAM_DOSYALAR.map((d) => '- [' + d.yol + '](' + HAM_KOK + '/' + d.yol + '): ' + d.aciklama),
    '',
    '## Kapsam Dışı (Kurulmaz ve Değiştirilmez)',
    '',
    '- `03-denenecekler/` ve `04-alternatifler/` dizinleri kurulum protokolü kapsamı dışındadır; okunmaz ve kurulmaz.',
    ''
  ];

  const paketParcalari = [
    '# spgroupenerji/agents-tr — Tam Kurulum Paketi (llms-full.txt)',
    '',
    'Kaynak Depo: ' + DEPO_URL,
    'Ham Kök: ' + HAM_KOK,
    'Sürümler: README=' + surumCikar(readme) + ' | KURULUM=' + surumCikar(kurulum) + ' | AGENTS-en=' + surumCikar(enAnayasa),
    'İlke: Varsayılan yalnız çalışılan aktif platform kurulur (çoklu istenirse PC\'de kurulu olanlar doğrulanıp yalnız onlara kurulur; kurulu olmayan platforma kurulum yapılmaz). Kurulum mekaniği platformunun güncel beceri ve resmî belgesine göre esnektir; ancak sarmalayıcılar, devre dışı bırakılan özellikler, araç sahipliği, <= 180 araç bütçesi ve kapsam dışı dizin kuralları bağlayıcıdır.',
    'Kapsam Dışı: 03-denenecekler/ ve 04-alternatifler/ dizinleri bu pakete dahil değildir; okunmaz ve kurulmaz.',
    ''
  ];

  for (const d of PAKET_DOSYALARI) {
    paketParcalari.push(AYIRAC);
    paketParcalari.push('DOSYA: ' + d.yol);
    paketParcalari.push('RAW: ' + HAM_KOK + '/' + d.yol);
    paketParcalari.push(AYIRAC);
    paketParcalari.push(dosyaOku(d.yol).replace(/\n+$/, ''));
    paketParcalari.push('');
  }

  return {
    llmsTxt: llmsSatirlar.join('\n'),
    llmsFullTxt: paketParcalari.join('\n')
  };
}

function siteHtmlUret() {
  const readme = dosyaOku('README.md');
  const kurulum = dosyaOku('KURULUM.md');
  const enAnayasa = dosyaOku('AGENTS-en.md');
  const hazirPrompt = hazirPromptCikar(kurulum);
  const satirlar = PAKET_DOSYALARI.map((d) =>
    '<tr><td><code>' + htmlKacis(d.yol) + '</code></td><td>' + htmlKacis(d.aciklama) + '</td><td><a href="./' + htmlKacis(d.yol) + '">Pages</a> · <a href="' + HAM_KOK + '/' + htmlKacis(d.yol) + '">Raw</a></td></tr>'
  ).join('\n        ');
  const ekSatirlar = EK_HAM_DOSYALAR.map((d) =>
    '<tr><td><code>' + htmlKacis(d.yol) + '</code></td><td>' + htmlKacis(d.aciklama) + '</td><td><a href="./' + htmlKacis(d.yol) + '">Pages</a> · <a href="' + HAM_KOK + '/' + htmlKacis(d.yol) + '">Raw</a></td></tr>'
  ).join('\n        ');

  return [
    '<!doctype html>',
    '<html lang="tr">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>SP GROUP Ajan Anayasası (agents-tr)</title>',
    '  <meta name="description" content="SP GROUP ajan anayasası, esnek platform kurulum protokolü, llms.txt ve llms-full.txt erişim kapısı.">',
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
    '  <p>Sürümler: <code>README ' + htmlKacis(surumCikar(readme)) + '</code> · <code>KURULUM ' + htmlKacis(surumCikar(kurulum)) + '</code> · <code>AGENTS-en ' + htmlKacis(surumCikar(enAnayasa)) + '</code></p>',
    '  <div class="kart">',
    '    <h2>Arama İndeksi Olmadan Doğrudan Erişim</h2>',
    '    <ul>',
    '      <li><strong>Tek dosya tam kurulum paketi:</strong> <a href="./llms-full.txt">llms-full.txt (Pages)</a> · <a href="' + HAM_KOK + '/llms-full.txt">llms-full.txt (Raw)</a></li>',
    '      <li><strong>Ajan dizin dosyası:</strong> <a href="./llms.txt">llms.txt (Pages)</a> · <a href="' + HAM_KOK + '/llms.txt">llms.txt (Raw)</a></li>',
    '      <li><strong>Terminal / Git klonu:</strong> <code>git clone --depth 1 ' + DEPO_URL + '</code></li>',
    '      <li><strong>GitHub Ağaç API:</strong> <a href="' + API_AGAC + '">' + API_AGAC + '</a></li>',
    '    </ul>',
    '  </div>',
    '  <h2>Kurulum İlkesi: Esnek Yöntem, Bağlayıcı Sınırlar</h2>',
    '  <p>Kodlama ajanları her aracı kendi platformunun güncel kurulum becerisi (<code>skill</code>) ve güncel resmî dokümantasyonu uyarınca platformuna en uygun şekilde kurar. Ancak depodaki ince tarayıcı sarmalayıcısı (<code>araclar/tarayici/sarmala.mjs</code> ile <code>chrome-devtools</code> varsayılan açık ve ilk araç çağrısında tembel başlatmalı), <code>jev-ultrafast</code> destekleyici gücünün <code>BU_CDP_URL</code> ile izin verilen tarayıcıya bağlanması, devre dışı bırakılan özellikler (<code>context-mode</code> hook yasağı, <code>trace serve-http</code> kapalı, <code>ripwire</code> MCP kurulmaz), varsayılan kapalı görev araçları (<code>rea</code>, <code>blender</code>, <code>mcp-gsc</code>, <code>geo-mcp</code>), <code>&le; 180</code> araç yüzeyi sınırı, tek sahip/tek daemon kuralı ve <code>03-denenecekler/</code> + <code>04-alternatifler/</code> kapsam dışlaması atlanamaz.</p>',
    '  <h2>Hazır Kurulum İstemi</h2>',
    '  <pre>' + htmlKacis(hazirPrompt) + '</pre>',
    '  <h2>Çekirdek Kurulum Belgeleri</h2>',
    '  <table><thead><tr><th>Dosya</th><th>Kapsam</th><th>Erişim</th></tr></thead><tbody>',
    '        ' + satirlar,
    '  </tbody></table>',
    '  <h2>Türkçe Kaynak ve Yardımcı Araçlar</h2>',
    '  <table><thead><tr><th>Dosya</th><th>Kapsam</th><th>Erişim</th></tr></thead><tbody>',
    '        ' + ekSatirlar,
    '  </tbody></table>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

function siteUret(hedefDizin) {
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  rmSync(hedefDizin, { recursive: true, force: true });
  mkdirSync(hedefDizin, { recursive: true });

  writeFileSync(join(hedefDizin, 'llms.txt'), llmsTxt, 'utf8');
  writeFileSync(join(hedefDizin, 'llms-full.txt'), llmsFullTxt, 'utf8');
  writeFileSync(join(hedefDizin, 'index.html'), siteHtmlUret(), 'utf8');
  writeFileSync(join(hedefDizin, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + PAGES_KOK + '/sitemap.xml\n', 'utf8');

  const tumDosyalar = [...PAKET_DOSYALARI, ...EK_HAM_DOSYALAR];
  for (const d of tumDosyalar) {
    const hedef = join(hedefDizin, d.yol);
    mkdirSync(dirname(hedef), { recursive: true });
    writeFileSync(hedef, dosyaOku(d.yol), 'utf8');
  }

  const urller = [
    PAGES_KOK + '/',
    PAGES_KOK + '/llms.txt',
    PAGES_KOK + '/llms-full.txt',
    ...tumDosyalar.map((d) => PAGES_KOK + '/' + d.yol)
  ];
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urller.map((u) => '  <url><loc>' + htmlKacis(u) + '</loc></url>'),
    '</urlset>',
    ''
  ].join('\n');
  writeFileSync(join(hedefDizin, 'sitemap.xml'), sitemap, 'utf8');
  console.log('Site üretildi: ' + hedefDizin + ' (' + (tumDosyalar.length + 5) + ' dosya)');
}

function calistir() {
  const args = process.argv.slice(2);
  const siteIdx = args.indexOf('--site');
  if (siteIdx >= 0) {
    const hedef = args[siteIdx + 1] || join(KOK, '_site');
    siteUret(hedef);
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
