import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, basename, isAbsolute, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { icerikleriUret, PAKET_DOSYALARI, EK_HAM_DOSYALAR } from './llms-uret.mjs';
import { configDogrula } from './tarayici/cekirdek.mjs';
import { aracKomutu } from './yerel/yerel-cekirdek.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const DAMGA_DESENI = /^version:\s*"(.+)"$/m;
const DAMGA_PARCALARI = /^v(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/;
const ILK_YIL = 2026;
const URL_DESENI = /https?:\/\/[^\s)\]]+/g;
const YAPI_BASLIGI = '## Depo Yapısı';
const ANAYASA_YASAK_ARACLAR = ['codegraph', 'gitnexus', 'graphify', 'trail-code', 'ripwire', 'serena', 'trace-mcp', 'context-mode', 'claude-mem', 'context7', 'chrome-devtools'];
const KAPSAM_DISI_MCP = ['trace-mcp', 'trace', 'claude-mem', 'graft', 'codegraph', 'gitnexus', 'graphify'];
const YASAK_HOOK_ADLARI = ['ripwire', 'graft-hooks', 'trail', 'context-mode'];
// ZCode'un sunucu şeması katıdır: listede olmayan bir alan sunucunun tamamının yüklenmesini engeller (resmî diagnosing-mcp becerisi, 2026-11-29).
const ZCODE_IZINLI_ALANLAR = ['type', 'command', 'args', 'cwd', 'env', 'enabled', 'timeoutMs', 'url', 'headers'];
const hatalar = [];
const hata = (m) => hatalar.push(m);
const oku = (p) => readFileSync(join(KOK, p), 'utf8');

const mdDosyalari = [];
// İzlenmeyen `md/` kullanıcı defteri denetim kapsamı dışındadır.
function tara(dir) {
  for (const ad of readdirSync(join(KOK, dir))) {
    if (ad.startsWith('.') || ad === '_site' || ad === 'node_modules' || ad === 'md') continue;
    const goreli = dir ? dir + '/' + ad : ad;
    if (statSync(join(KOK, goreli)).isDirectory()) tara(goreli);
    else if (ad.endsWith('.md')) mdDosyalari.push(goreli);
  }
}
tara('');

const readme = oku('README.md');
const satirlar = readme.split(/\r?\n/);

if (existsSync(join(KOK, 'AGENTS.md'))) hata('Depo kökünde AGENTS.md olmamalı (araç çakışması)');

// Damga vYYYYMMDDHHMM biçiminde ve gerçek bir tarih/saat olmalı.
function damgaGecerliMi(damga) {
  const m = damga.match(DAMGA_PARCALARI);
  if (!m) return false;
  const [yil, ay, gun, saat, dakika] = m.slice(1).map(Number);
  return yil >= ILK_YIL && ay >= 1 && ay <= 12 && gun >= 1 && new Date(Date.UTC(yil, ay, 0)).getUTCDate() >= gun && saat <= 23 && dakika <= 59;
}

for (const d of mdDosyalari) {
  if (d.startsWith('docs/kararlar/')) continue;
  const metin = oku(d);
  if (!metin.startsWith('---')) continue;
  const m = metin.match(DAMGA_DESENI);
  if (!m) {
    hata('Frontmatter sürüm damgası yok: ' + d);
    continue;
  }
  const damga = m[1];
  if (!damgaGecerliMi(damga)) hata('Geçersiz sürüm damgası: ' + d + ' -> ' + damga);
  const anahtar = d === 'README.md' ? 'README.md' : d.endsWith('/README.md') ? d.slice(0, d.length - 9) : d;
  const satir = satirlar.find((s) => s.startsWith('|') && s.includes(anahtar));
  if (!satir || !satir.includes(damga)) hata('Katalog satırı eksik veya damga farklı: ' + anahtar + ' -> ' + damga);
  try {
    if (!execFileSync('git', ['tag', '--list', damga], { cwd: KOK }).toString().trim()) hata('Release tag eksik: ' + damga);
  } catch {
    hata('git tag kontrolü çalışmadı: ' + damga);
  }
}

// README'deki Depo Yapısı tablosu, izlenen her dosyayı ya dosya yoluyla ya da üst diziniyle listeler.
function yapiDenetle() {
  const bas = satirlar.indexOf(YAPI_BASLIGI);
  if (bas < 0) {
    hata('README.md içinde "' + YAPI_BASLIGI + '" bölümü yok');
    return;
  }
  const hucreler = [];
  for (const s of satirlar.slice(bas + 1)) {
    if (s.startsWith('## ')) break;
    const m = s.match(/^\| `([^`]+)` \|/);
    if (m) hucreler.push(m[1]);
  }
  const izlenen = execFileSync('git', ['ls-files'], { cwd: KOK, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const dosya of izlenen) {
    if (!hucreler.some((h) => h === dosya || (h.endsWith('/') && dosya.startsWith(h)))) hata('Depo Yapısı tablosunda eksik dosya: ' + dosya);
  }
}
yapiDenetle();

const tr = oku('AGENTS-tr.md');
const en = oku('AGENTS-en.md');
const trDamga = (tr.match(DAMGA_DESENI) || [])[1];
const enDamga = (en.match(DAMGA_DESENI) || [])[1];
if (!trDamga || trDamga !== enDamga) hata('Çeviri damgası kaynakla eşleşmiyor: ' + trDamga + ' -> ' + enDamga);
const numara = (t, desen) => [...t.matchAll(desen)].map((x) => x[1]).join(',');
if (numara(tr, /^(\d+\.\d+)\.\s/gm) !== numara(en, /^(\d+\.\d+)\.\s/gm)) hata('Çeviri kural numaraları eşleşmiyor');
if (numara(tr, /^## (\d+)\./gm) !== numara(en, /^## (\d+)\./gm)) hata('Çeviri bölüm numaraları eşleşmiyor');
if (!tr.includes('Türkçe iletişim')) hata('Türkçe kaynakta Türkçe iletişim kuralı yok');
if (!en.includes('communicate with me in Turkish')) hata('İngilizce çeviride Türkçe iletişim kuralı yok');

for (const [ad, metin] of [['AGENTS-tr.md', tr], ['AGENTS-en.md', en]]) {
  for (const no of ['1', '10']) {
    const satir = (metin.match(new RegExp('^4\\.' + no + '\\. .*$', 'm')) || [''])[0].toLowerCase();
    for (const arac of ANAYASA_YASAK_ARACLAR) if (satir.includes(arac)) hata('§4.' + no + ' araç adı taşımamalı: ' + ad + ' -> ' + arac);
  }
}

for (const d of readdirSync(KOK)) {
  if (d.startsWith('.') || !statSync(join(KOK, d)).isDirectory()) continue;
  const r = join(d, 'README.md');
  const l = join(d, 'linkler.md');
  if (!existsSync(join(KOK, r)) || !existsSync(join(KOK, l))) continue;
  const a = (oku(r).match(URL_DESENI) || []).join('|');
  const b = (oku(l).match(URL_DESENI) || []).join('|');
  if (a !== b) hata('Bağlantı listesi README ile eşleşmiyor: ' + d);
}

for (const d of mdDosyalari) {
  for (const m of oku(d).matchAll(/\]\(([^)#][^)]*)\)/g)) {
    const hedef = m[1].split('#')[0];
    if (/^(https?:\/\/|mailto:)/.test(hedef)) continue;
    if (!existsSync(join(KOK, dirname(d), hedef))) hata('Kırık iç link: ' + d + ' -> ' + m[1]);
  }
}

const eksikLlmsKaynak = [...PAKET_DOSYALARI, ...EK_HAM_DOSYALAR].filter((d) => !existsSync(join(KOK, d.yol)));
for (const d of eksikLlmsKaynak) hata('llms kaynağı eksik: ' + d.yol);
if (eksikLlmsKaynak.length === 0) {
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  const okuLf = (p) => oku(p).replace(/\r\n/g, '\n');
  if (!existsSync(join(KOK, 'llms.txt')) || okuLf('llms.txt') !== llmsTxt) hata('llms.txt eksik veya güncel değil (node araclar/llms-uret.mjs)');
  if (!existsSync(join(KOK, 'llms-full.txt')) || okuLf('llms-full.txt') !== llmsFullTxt) hata('llms-full.txt eksik veya güncel değil (node araclar/llms-uret.mjs)');
}

// Ortam denetimi: filo platformlarının MCP girdileri ve hook'ları depo sınırlarına karşı ölçülür; yalnız okunur.
function cevreDenetle() {
  const ev = homedir();

  // Tanımlı bir girdinin komutunu ve tüm argümanlarını tek düzeye indirir (OpenCode'da komut dizi olabilir).
  function komutVeArgumanlar(tanim) {
    const komutDizisi = Array.isArray(tanim && tanim.command) ? tanim.command.map(String) : [];
    return {
      komut: String(komutDizisi[0] || (tanim && tanim.command) || '').split(/[\\/]/).pop(),
      args: [...komutDizisi.slice(1), ...(Array.isArray(tanim && tanim.args) ? tanim.args.map(String) : [])]
    };
  }

  // Sürümsüz npx -y, uvx ve git+ adreslerini bulur: çözülmemiş yüzen sürüm kullanımı hatadır.
  function surumsuzBulgular(tanim) {
    const { komut, args } = komutVeArgumanlar(tanim);
    const bulgular = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (/@latest$/.test(a) || /@main$/.test(a) || /@master$/.test(a)) bulgular.push(a);
      if (a === '-y' && args[i + 1] && !/@[\w.-]*\d/.test(args[i + 1])) bulgular.push(args[i + 1]);
      if (/^git\+https?:\/\//.test(a) && !/@[0-9a-fv]/.test(a.slice(a.indexOf('://') + 3))) bulgular.push(a);
    }
    if (/^uvx(\.exe)?$/.test(komut)) {
      const kaynak = args.indexOf('--from');
      const belirtim = kaynak >= 0 ? args[kaynak + 1] : args.find((x) => !x.startsWith('-'));
      if (belirtim && !/(==|@)/.test(belirtim) && !bulgular.includes(belirtim)) bulgular.push(belirtim);
    }
    return [...new Set(bulgular)];
  }

  // YAML akış dizisini (['-y', 'paket']) tırnak dışındaki virgüllerden böler; tırnak işaretleri atılır.
  function akisDizisi(metin) {
    const parcalar = [];
    let suAn = '';
    let tirnak = '';
    for (const karakter of metin) {
      if (tirnak) {
        if (karakter === tirnak) tirnak = '';
        else suAn += karakter;
      } else if (karakter === "'" || karakter === '"') tirnak = karakter;
      else if (karakter === ',') {
        parcalar.push(suAn.trim());
        suAn = '';
      } else suAn += karakter;
    }
    if (suAn.trim()) parcalar.push(suAn.trim());
    return parcalar;
  }
  const tirnaksiz = (deger) => deger.replace(/^(['"])(.*)\1$/, '$2').trim();

  // DSH yaması YAML'dir ve `!!js` etiketi taşır; satır düzeyinde çözülür. Her `- id:` bloğunda sunucu adı, komut, argümanlar ve `env` altındaki `TARAYICI_AJAN` ajan kimliği toplanır; yorum satırına alınmış blok kapalı sayılır.
  function dshGirdileri(metin) {
    const girdiler = [];
    let girdi = null;
    let listeBekliyor = false;
    for (const satir of metin.split(/\r?\n/)) {
      const id = /^\s*(#?)\s*-\s*id:\s*(\S+)\s*$/.exec(satir);
      if (id) {
        girdi = { ad: '', kapali: id[1] === '#', tanim: {} };
        listeBekliyor = false;
        girdiler.push(girdi);
        continue;
      }
      if (!girdi) continue;
      const oge = /^\s*(#?)\s*-\s+(.+?)\s*$/.exec(satir);
      if (listeBekliyor && oge && (oge[1] === '#') === girdi.kapali) {
        girdi.tanim.args.push(tirnaksiz(oge[2]));
        continue;
      }
      const ajan = /^\s*(#?)\s*TARAYICI_AJAN:\s*(['"]?)([\w.-]+)\2\s*$/.exec(satir);
      if (ajan) {
        if ((ajan[1] === '#') === girdi.kapali) girdi.tanim.env = { ...(girdi.tanim.env || {}), TARAYICI_AJAN: ajan[3] };
        continue;
      }
      listeBekliyor = false;
      const alan = /^\s*(#?)\s*(serverName|command|args):\s*(.*?)\s*$/.exec(satir);
      if (!alan || (alan[1] === '#') !== girdi.kapali) continue;
      if (alan[2] === 'serverName') girdi.ad = alan[3];
      else if (alan[2] === 'command') girdi.tanim.command = tirnaksiz(alan[3]);
      else {
        girdi.tanim.args = alan[3].startsWith('[') ? akisDizisi(alan[3].slice(1, alan[3].lastIndexOf(']'))) : [];
        listeBekliyor = alan[3] === '';
      }
    }
    return girdiler.filter((g) => g.ad).map((g) => [g.ad, { ...g.tanim, disabled: g.kapali }]);
  }

  // chrome-devtools köprüsünün ajan başına port aralığını seçen kimlik; platform MCP girdisinde `env.TARAYICI_AJAN` olarak yazılır.
  const AJAN_KIMLIKLERI = { ZCode: 'zcode', Antigravity: 'antigravity', OpenCode: 'opencode', 'DeepSeek Harness': 'dsh' };
  let tarayiciKatmaniKurulu = false;

  function girdileriYaz(platform, girdiler) {
    let yerelAraclarVar = false;
    if (!girdiler.length) {
      console.log(platform + ': MCP girdisi yok');
    } else {
      const kapali = girdiler.filter(([, tanim]) => tanim.disabled === true || tanim.enabled === false).map(([ad]) => ad);
      const etik = girdiler.filter(([ad]) => !kapali.includes(ad)).map(([ad]) => ad);
      console.log(platform + ': ' + etik.length + ' etkin' + (etik.length ? ' (' + etik.join(', ') + ')' : '') + ', ' + kapali.length + ' kapalı' + (kapali.length ? ' (' + kapali.join(', ') + ')' : ''));
      for (const [ad, tanim] of girdiler) {
        if (KAPSAM_DISI_MCP.includes(ad)) console.log('UYARI ' + platform + ': kapsam dışı araç kalıntısı: ' + ad);
        if (ad === 'chrome-devtools' && !kapali.includes(ad)) {
          tarayiciKatmaniKurulu = true;
          const ajan = (tanim.env && tanim.env.TARAYICI_AJAN) || '';
          if (ajan !== AJAN_KIMLIKLERI[platform]) hata(platform + ': chrome-devtools girdisinde TARAYICI_AJAN=' + (ajan || '(yok)') + '; beklenen: ' + AJAN_KIMLIKLERI[platform]);
        }
        if (ad === 'yerel-araclar' && !kapali.includes(ad)) {
          yerelAraclarVar = true;
          const { args } = komutVeArgumanlar(tanim);
          const yol = args[0] || '';
          if (!yol || !isAbsolute(yol) || basename(yol).toLowerCase() !== 'yerel-araclar.mjs') hata(platform + ': yerel-araclar girdisi kalıcı kopyayı göstermeli ({args: [<mutlak yol>/yerel-araclar.mjs]}): ' + (yol || '(yok)'));
          else console.log('Yerel araç köprüsü: ' + yol);
        }
        const bulgular = surumsuzBulgular(tanim);
        if (!bulgular.length) continue;
        if (/plugins[\\/]/.test(JSON.stringify(tanim))) console.log('UYARI ' + platform + ': eklenti kaynaklı sunucu, sürüm eklentiye ait: ' + ad + ' (' + bulgular.join(', ') + ')');
        else for (const b of bulgular) hata(platform + ': sürümsüz paket: ' + ad + ' -> ' + b);
      }
      const tekrar = girdiler.map(([ad]) => ad).filter((ad, i, t) => t.indexOf(ad) !== i);
      if (tekrar.length) hata(platform + ': aynı MCP sunucusu iki kez tanımlı: ' + [...new Set(tekrar)].join(', '));
    }
    if (!yerelAraclarVar) hata(platform + ': yerel-araclar girdisi yok; KURULUM Aşama 3 ile yerel araç köprüsü kurulmalı');
  }

  function jsonOku(yol) {
    if (!existsSync(yol)) return null;
    let ham = readFileSync(yol, 'utf8').replace(/^\uFEFF/, '');
    if (/\.jsonc$/.test(yol)) ham = ham.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, dizi) => dizi || '').replace(/,\s*([}\]])/g, '$1');
    try {
      return { veri: JSON.parse(ham) };
    } catch (e) {
      return { hata: e.message };
    }
  }

  // ZCode araç şemalarını erteler ve MCP instructions'ı modele iletmez (2026-12-02 oturum ölçümü): köprünün talimatı SessionStart kancasıyla taşınır; kancanın betiği MCP girdisiyle aynı kalıcı kopyadır.
  function zcodeTalimatKancasiDenetle(v) {
    const hooks = v.hooks && typeof v.hooks === 'object' ? v.hooks : {};
    const kancalar = ((hooks.events && Array.isArray(hooks.events.SessionStart) ? hooks.events.SessionStart : []).flatMap((oge) => (oge && Array.isArray(oge.hooks) ? oge.hooks : [])));
    const betikBul = (args) => Array.isArray(args) && args.find((a) => typeof a === 'string' && isAbsolute(a) && basename(a).toLowerCase() === 'yerel-araclar.mjs');
    const kanca = kancalar.find((k) => k && k.type === 'process' && k.args && k.args.includes('--talimat') && betikBul(k.args));
    if (Object.keys(hooks).length && hooks.enabled !== true) hata('ZCode: hooks.enabled true olmalı; olmadan yapılandırma dosyası kancaları çalışmaz');
    if (!kanca) {
      hata('ZCode: yerel araç köprüsü talimat kancası yok; KURULUM Aşama 3 ile hooks.events.SessionStart altına --talimat kancası kurulmalı');
      return;
    }
    const betik = betikBul(kanca.args);
    console.log('Yerel araç köprüsü talimat kancası: ' + betik + ' --talimat');
    if (typeof kanca.command !== 'string' || !isAbsolute(kanca.command)) hata('ZCode: talimat kancası command mutlak yol olmalı: ' + (kanca.command || '(yok)'));
    const kopru = ham(v).find(([ad]) => ad === 'yerel-araclar');
    const kopruBetigi = kopru ? komutVeArgumanlar(kopru[1]).args[0] : '';
    if (kopruBetigi && resolve(betik).toLowerCase() !== resolve(kopruBetigi).toLowerCase()) hata('ZCode: talimat kancası MCP girdisiyle aynı kalıcı kopyayı göstermeli: ' + betik);
  }

  // OpenCode'ta sunucular `mcp.servers` altında ya da doğrudan `mcp` altında adla anahtarlanır.
  const ham = (veri) => {
    const mcp = veri && veri.mcp;
    if (!mcp) return [];
    const deger = mcp.servers && typeof mcp.servers === 'object' ? mcp.servers : mcp;
    return Array.isArray(deger) ? deger.map((t) => [t.name, t]) : Object.entries(deger);
  };
  const platformlar = [
    ['ZCode', [join(ev, '.zcode', 'cli', 'config.json')], (v) => ham(v), (v, yol) => {
      const kancalar = JSON.stringify(v.hooks || {});
      for (const ad of YASAK_HOOK_ADLARI) if (kancalar.includes(ad)) hata('ZCode: yasak hook (' + yol + '): ' + ad);
      for (const [ad, tanim] of ham(v)) for (const alan of Object.keys(tanim)) if (!ZCODE_IZINLI_ALANLAR.includes(alan)) hata('ZCode: tanınmayan alan, sunucu yüklenmez (' + ad + '): ' + alan);
    }],
    ['Antigravity', [join(ev, '.gemini', 'config', 'mcp_config.json')], (v) => Object.entries((v && v.mcpServers) || {})],
    ['OpenCode', [join(ev, '.config', 'opencode', 'opencode.jsonc'), join(ev, '.config', 'opencode', 'opencode.json')], (v) => ham(v, 'servers')],
    ['DeepSeek Harness', [join(ev, '.dsh', 'cordis.patch.yml')], null]
  ];
  for (const [platform, yollar, cikar, ek] of platformlar) {
    const yol = yollar.find((y) => existsSync(y));
    if (!yol) {
      console.log(platform + ': yapılandırma yok');
      continue;
    }
    if (!cikar) {
      girdileriYaz(platform, dshGirdileri(readFileSync(yol, 'utf8')));
      continue;
    }
    const okunan = jsonOku(yol);
    if (okunan.hata) {
      hata(platform + ': yapılandırma çözülemedi (' + yol + '): ' + okunan.hata);
      continue;
    }
    if (ek) ek(okunan.veri, yol);
    girdileriYaz(platform, cikar(okunan.veri));
    if (platform === 'ZCode') zcodeTalimatKancasiDenetle(okunan.veri);
  }
  // Tarayıcı katmanı kuruluysa Chrome seçimi yapılmış olmalı: geçerli `tarayici.json` ve var olan ayrılan Chrome (KURULUM.md Aşama 3a).
  if (tarayiciKatmaniKurulu) {
    const yol = join(ev, '.agents', 'tarayici.json');
    if (!existsSync(yol)) hata('Tarayıcı: tarayici.json yok (' + yol + '); KURULUM.md Aşama 3a ile Chrome seçimi yapılmalı');
    else {
      try {
        const config = configDogrula(JSON.parse(readFileSync(yol, 'utf8').replace(/^\uFEFF/, '')));
        if (existsSync(config.uygulama)) {
          const kopru = Object.entries(config.kopruBaslangiclari).map(([ajan, bas]) => ajan + '=' + bas).join(', ');
          console.log('Tarayıcı: ayrılan Chrome ' + config.uygulama + '; Chrome portları ' + config.chromePortlari.alt + '-' + config.chromePortlari.ust + '; köprü başlangıçları ' + kopru + '; genel köprü ' + config.genelKopruPortlari.alt + '-' + config.genelKopruPortlari.ust);
        } else hata('Tarayıcı: ayrılan Chrome bulunamadı: ' + config.uygulama);
      } catch (e) {
        hata('Tarayıcı: tarayici.json geçersiz: ' + e.message);
      }
    }
  }
  // Yerel araç ikilileri: bilgi satırı; eksiklik Aşama 5'te köprünün --kendini-dene çıktısıyla birlikte raporlanır.
  for (const ad of ['ripwire', 'trail']) {
    let arac = null;
    try {
      arac = aracKomutu(ad);
    } catch (e) {
      console.log('Yerel araç ' + ad + ': ' + (e instanceof Error ? e.message : String(e)));
      continue;
    }
    console.log('Yerel araç ' + ad + ': ' + (arac ? 'bulundu (' + arac.yol + ')' : 'bulunamadı (PATH ya da ' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ')'));
  }
  console.log('Ortam denetimi bitti.');
}

if (process.argv.includes('--cevre')) cevreDenetle();

if (hatalar.length) {
  console.error('Doğrulama başarısız (' + hatalar.length + '):');
  for (const h of hatalar) console.error(' - ' + h);
  process.exit(1);
}
console.log('Doğrulama geçti: ' + mdDosyalari.length + ' belge; damga, katalog, tag, TR-EN paritesi, yapı tablosu, bağlantı ve araç adı denetimi temiz');
