import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

export const UYARLAMA_BASI = '<!-- agents-tr:uyarlama:start -->';
export const UYARLAMA_SONU = '<!-- agents-tr:uyarlama:end -->';

const TARAYICI_ORTAK = '> **agents-tr uyarlaması (yönetilen blok):** Bu repoda tarayıcı erişimi tek yüzeydir: `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...` (agent-browser) ve `node ~/.agents/agents-tr/tarayici/tarayici.mjs cd <araç> ...` (Chrome DevTools CLI/MCP araç adları). Ham `agent-browser`/`chrome-devtools` çağrılmaz; Chrome DevTools MCP sunucusu kayıtlı değildir; MCP yapılandırma dosyası aranmaz. Aşağıdaki ham komut ve MCP araç adları sarmalayıcıya eşlenir; tarayıcı yalnız ayrılmış Chrome\'dur (kişisel Chrome\'a dokunulmaz).';

export const UYARLANAN_BECERILER = Object.freeze({
  'agent-browser': Object.freeze([
    TARAYICI_ORTAK,
    '> **agent-browser eşlemesi:** `agent-browser <komut> ...` → `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab <komut> ...` (`skills get core` dahil).',
    '> **Günlük akış (önce bunu uygula):** sayfayı metin olarak gör: `ab snapshot -i` (etkileşimli öğeler `@eN` ref\'leriyle gelir); öğeye ref ile dokun: `ab click @e3 --observe`, `ab fill @e2 "metin"`, `ab press Enter`; gezinme ya da sekme değişiminden sonra `snapshot` yenile; bekle: `ab wait --text "..."`; öğe ara: `ab find role button click --name "Gönder"`; çok adımı tek çağrıda topla: `ab --observe batch "snapshot -i" "click @e3"`; sayfa metni: `ab get text body` ya da `ab read <url>`.',
    '> **Ekran görüntüsü kuralı:** `screenshot` yalnız kullanıcı isterse ya da DOM\'un gösteremediği durumda (canvas, görsel düzen) alınır; öğe varlığı ve yüklenme kontrolü için asla `screenshot` değil `snapshot`/`wait` kullanılır; snapshot daha hızlıdır ve çok daha az token harcar.',
    '> **İki araç:** günlük iş, okuma, tıklama/form → `ab`; derin teşhis (konsol, ağ, `evaluate_script`, performans/LCP, heap, source-map) → `cd`; ikisi aynı ayrılmış Chrome\'a bağlanır.',
    '> **Sekme kurtarma:** sarmalayıcı oturumu `--pin-tab` ile bir sekmeye bağlar; bağlı sekme kapanırsa ilk komut otomatik yeni sekme açıp komutu tekrarlar; yine `tab_gone` görürsen `ab tab new about:blank` çalıştır.'
  ]),
  'chrome-devtools-cli': Object.freeze([
    TARAYICI_ORTAK,
    '> **chrome-devtools eşlemesi:** `chrome-devtools <araç> ...` → `node ~/.agents/agents-tr/tarayici/tarayici.mjs cd <araç> ...`; `start/status/stop` gerekmez, sarmalayıcı ayrılmış Chrome oturumuna bağlanır.',
    '> **İş bölümü:** günlük gezinme/okuma/tıklama/form → `ab` (`snapshot -i`, `@eN`, `--observe`, `batch`); `cd` yalnız derin teşhis için: `take_snapshot` uid\'leri, `evaluate_script`, `list_console_messages`, `list_network_requests`, `performance_*`, `take_heapsnapshot`, source-map. `take_screenshot` yalnız kullanıcı isterse ya da DOM\'un gösteremediği durumda; öğe/yükleme kontrolü için değil.'
  ]),
  'memory-leak-debugging': Object.freeze([
    TARAYICI_ORTAK,
    '> **Bellek araçları:** `take_heapsnapshot`, `get_heapsnapshot_*`, `compare_heapsnapshots`, `close_heapsnapshot` CLI alt komutlarıdır (`cd ...`); `--memoryDebugging` MCP bayrağı ve MCP yapılandırması aranmaz.'
  ]),
  'debug-optimize-lcp': Object.freeze([
    TARAYICI_ORTAK,
    '> **LCP araçları:** `performance_*`, `navigate_page`, `evaluate_script`, `list_network_requests` CLI alt komutlarıdır (`cd ...`).'
  ]),
  troubleshooting: Object.freeze([
    TARAYICI_ORTAK,
    '> **Teşhis:** MCP yapılandırma dosyalarını arama/okuma adımlarını atla; `node ~/.agents/agents-tr/tarayici/tarayici.mjs durum` ve `... cd <araç> --help` kullan.'
  ]),
  'sp-gorsel-tedarik': Object.freeze([
    TARAYICI_ORTAK,
    '> **Sayfa araçları:** Günlük açma/okuma → `ab`; sayfa içi betik, DOM ölçümü ve ekran görüntüsü → `cd`. Sarmalayıcı ayrılmış Chrome\'u gerektiğinde başlatır; bağlı Chrome/CDP oturumu ön koşul değildir; araç yokluğu `durum` denemeden bildirilmez.'
  ]),
  'sp-google-web-ai': Object.freeze([
    TARAYICI_ORTAK,
    '> **sp-google-web-ai eşlemesi:** Günlük tarayıcı adımları `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...`, cerrahi DOM çıkarımı/ölçüm `cd ...` üzerinden yürütülür; `agent-browser`/`chrome-devtools-mcp` MCP araçları veya ham CLI çağrılmaz. Önceden bağlı Chrome/CDP oturumu gerekmez: sarmalayıcı ayrılmış Chrome\'u gerektiğinde başlatır, durumu `node ~/.agents/agents-tr/tarayici/tarayici.mjs durum` verir. Tarayıcı/CLI yokluğu `durum` ve `ab --version` denemeden bildirilmez; günlük akış `agent-browser` becerisinin `agents-tr:uyarlama` bloğundaki gibidir (`snapshot -i`, `@eN`, `click --observe`, `fill`, `press`, `wait --text`, `get text`/`read`, `batch`).'
  ]),
  'sp-video-tedarik': Object.freeze([
    TARAYICI_ORTAK,
    '> **Sayfa araçları:** Günlük açma/okuma → `ab`; sayfa içi betik, ağ incelemesi, DOM ölçümü → `cd`. Sarmalayıcı ayrılmış Chrome\'u gerektiğinde başlatır; bağlı Chrome/CDP oturumu ön koşul değildir; araç yokluğu `durum` denemeden bildirilmez.'
  ]),
  'ripwire-mcp': Object.freeze([
    '> **agents-tr uyarlaması (yönetilen blok):** Bu repoda ripwire\'ın resmî MCP sunucusu kayıtlı değildir; `ripwire wrap` çalıştırılmaz/önerilmez. Ajan yüzeyi `yerel-araclar` köprüsünün `ripwire` aracıdır (8 eylem); iş akışı `ripwire-*` becerileri ve `arac-rolleri.md` ile eşlenir.'
  ])
});

const KULLANIM = 'Kullanım: node araclar/beceri-uyarla.mjs [--kok <beceri kökü>] [--kuru-calisma] [--denetle] [--json]';

function blokOlustur(ad) {
  return [UYARLAMA_BASI, ...UYARLANAN_BECERILER[ad], UYARLAMA_SONU].join('\n');
}

function blokYerlestir(icerik, blok) {
  const nl = icerik.includes('\r\n') ? '\r\n' : '\n';
  const blokNl = blok.split('\n').join(nl);
  const bas = icerik.indexOf(UYARLAMA_BASI);
  const son = bas >= 0 ? icerik.indexOf(UYARLAMA_SONU, bas + UYARLAMA_BASI.length) : -1;
  if (bas >= 0 && son >= 0) {
    const yeni = icerik.slice(0, bas) + blokNl + icerik.slice(son + UYARLAMA_SONU.length);
    return { icerik: yeni, degisti: yeni !== icerik };
  }
  const on = icerik.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  let yeni;
  if (on) {
    let kalan = icerik.slice(on[0].length);
    let bos = '';
    if (kalan.startsWith(nl)) { bos = nl; kalan = kalan.slice(nl.length); }
    yeni = on[0] + bos + blokNl + nl + (kalan ? nl + kalan : '');
  } else {
    yeni = blokNl + nl + (icerik ? nl + icerik : '');
  }
  return { icerik: yeni, degisti: true };
}

export function beceriUyarla({ kok = path.join(os.homedir(), '.agents', 'skills'), kuruCalisma = false } = {}) {
  const kokDizin = path.resolve(kok);
  const guncellenen = [];
  const atlanan = [];
  for (const ad of Object.keys(UYARLANAN_BECERILER)) {
    const dosya = path.join(kokDizin, ad, 'SKILL.md');
    if (!fs.existsSync(dosya)) { atlanan.push({ ad, neden: 'yok' }); continue; }
    const icerik = fs.readFileSync(dosya, 'utf8');
    const sonuc = blokYerlestir(icerik, blokOlustur(ad));
    if (sonuc.degisti) {
      if (!kuruCalisma) fs.writeFileSync(dosya, sonuc.icerik, 'utf8');
      guncellenen.push({ ad, durum: 'guncellendi' });
    }
  }
  return { kok: kokDizin, guncellenen, atlanan, degisti: guncellenen.length > 0, kuruCalisma };
}

export function beceriDenetle({ kok = path.join(os.homedir(), '.agents', 'skills') } = {}) {
  const kokDizin = path.resolve(kok);
  const hatalar = [];
  const atlanan = [];
  for (const ad of Object.keys(UYARLANAN_BECERILER)) {
    const dosya = path.join(kokDizin, ad, 'SKILL.md');
    if (!fs.existsSync(dosya)) { atlanan.push(ad); continue; }
    const icerik = fs.readFileSync(dosya, 'utf8').replace(/\r\n?/g, '\n');
    if (!icerik.includes(blokOlustur(ad))) hatalar.push(ad + ': agents-tr:uyarlama bloğu eksik veya eski');
  }
  return { kok: kokDizin, gecerli: hatalar.length === 0, hatalar, atlanan };
}

function ana() {
  let degerler;
  try {
    ({ values: degerler } = parseArgs({
      options: {
        kok: { type: 'string' },
        'kuru-calisma': { type: 'boolean' },
        denetle: { type: 'boolean' },
        json: { type: 'boolean' }
      }
    }));
  } catch (hata) {
    process.stderr.write('Kullanım hatası: ' + hata.message + '\n' + KULLANIM + '\n');
    process.exit(2);
  }
  const kok = degerler.kok ? path.resolve(degerler.kok) : path.join(os.homedir(), '.agents', 'skills');
  if (degerler.denetle) {
    const sonuc = beceriDenetle({ kok });
    if (degerler.json) process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
    else process.stdout.write(sonuc.gecerli ? 'Beceri uyarlaması doğrulandı: ' + sonuc.kok + '\n' : 'Beceri uyarlaması eksik: ' + sonuc.hatalar.join('; ') + '\n');
    if (!sonuc.gecerli) process.exitCode = 1;
    return;
  }
  const sonuc = beceriUyarla({ kok, kuruCalisma: degerler['kuru-calisma'] === true });
  if (degerler.json) process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
  else {
    process.stdout.write('Beceri uyarlaması: ' + sonuc.guncellenen.length + ' güncellendi, ' + sonuc.atlanan.length + ' atlandı' + (sonuc.kuruCalisma ? ' (kuru çalışma)' : '') + '\n');
    for (const oge of sonuc.guncellenen) process.stdout.write('- ' + oge.ad + '\n');
    for (const oge of sonuc.atlanan) process.stdout.write('- atlandı: ' + oge.ad + ' (' + oge.neden + ')\n');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) ana();
