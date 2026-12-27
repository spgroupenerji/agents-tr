import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { komutYoluBul } from './tarayici/komut.mjs';
import { BLOK_ISARETLERI } from './kural-sozlesme.mjs';

export const SUNUCULAR = Object.freeze(['context7', 'serena', 'yerel-araclar', 'context-mode', 'fastsh', 'officecli', 'docling']);
export const CEKIRDEK_SUNUCULAR = Object.freeze(['context7', 'serena', 'yerel-araclar', 'context-mode']);
export const OPSIYONEL_SUNUCULAR = Object.freeze(['officecli', 'docling']);
export const KALDIRILAN_SUNUCULAR = Object.freeze(['chrome-devtools', 'trail']);

export const ZAMAN_ASIMI_SN = Object.freeze({
  context7: 240,
  serena: 300,
  'yerel-araclar': 300,
  'context-mode': 600,
  fastsh: 240,
  officecli: 240,
  docling: 600
});

// fastsh MCP girdisi kurucunun (fastsh install --with-rules) mülküdür; ajan-yaz doğrular, yazmaz.
export const KURUCU_SUNUCULARI = Object.freeze(['fastsh']);

export const PLATFORM_ADLARI = Object.freeze(['zcode', 'antigravity', 'opencode']);

export const PLATFORM_YOLLARI = Object.freeze({
  zcode: Object.freeze({ yapilandirma: Object.freeze(['.zcode', 'cli', 'config.json']), kural: Object.freeze(['.zcode', 'AGENTS.md']) }),
  antigravity: Object.freeze({
    yapilandirma: Object.freeze(['.gemini', 'config', 'mcp_config.json']),
    kancalar: Object.freeze(['.gemini', 'config', 'hooks.json']),
    kural: Object.freeze(['.gemini', 'AGENTS.md']),
    ekKural: Object.freeze(['.gemini', 'config', 'rules', 'agents-tr-ek.md'])
  }),
  opencode: Object.freeze({ yapilandirma: Object.freeze(['.config', 'opencode', 'opencode.json']), kural: Object.freeze(['.config', 'opencode', 'AGENTS.md']) })
});

export const KANCA_ZAMAN_ASIMI_MS = 5000;

// Resmî ZCode kanca sözleşmesi (zcode-guide 0.3.0): SessionStart eşleşme değerleri startup|resume|fork|clear|compact; hepsi kapsanır.
export const TALIMAT_ESLESME = 'startup|resume|fork|clear|compact';
// Düzen kapısı eşleyicisi: Serena/ripwire/trail/context-mode/fastsh çağrıları oturum işareti koyar; kapı Edit/Write, Serena sembolik düzenlemesi ve fastsh yazma komutunu denetler.
export const DUZEN_ESLESME = '^(Edit|Write|mcp__serena__.*|mcp__fastsh__.*|mcp__yerel-araclar__ripwire)$';

// Platforma özel tarif değerleri: serena --context ve context-mode --agent ölçülen kurulumlardan.
const SERENA_BAGLAMLARI = Object.freeze({ zcode: 'zcode', antigravity: 'antigravity', opencode: 'ide' });
const CONTEXT_MODE_AJANLARI = Object.freeze({ zcode: 'zcode', antigravity: 'gemini', opencode: 'opencode' });

// npm ile kurulan sunucuların paket adı, varsayılan girdisi ve girdiden sonraki ek argümanlar.
const NPM_TARIFLERI = Object.freeze({
  context7: Object.freeze({ paket: '@upstash/context7-mcp', girdi: 'dist/index.js', ekler: Object.freeze([]) }),
  'context-mode': Object.freeze({ paket: 'context-mode', girdi: 'server.mjs', ekler: Object.freeze([]) }),
  officecli: Object.freeze({ paket: '@officecli/officecli', girdi: 'officecli.js', ekler: Object.freeze(['mcp']) })
});

const DOCLING_ORTAM = Object.freeze({
  DOCLING_MCP_CONVERSION_MODE: 'local',
  DOCLING_MCP_DO_TABLE_STRUCTURE: 'true',
  DOCLING_MCP_OCR_ENGINE: 'rapidocr',
  DOCLING_MCP_OCR_LANG: 'iso:tr,iso:en',
  DO_NOT_TRACK: '1',
  HF_HUB_DISABLE_TELEMETRY: '1'
});

const BLOK_BASLIGI = '## Tool order (agents-tr)';
const INGILIZCE_BOLUM = '## English — rule block';

export function varsayilanKok() {
  return path.join(os.homedir(), '.agents', 'agents-tr');
}

function npmKoku(env, platform) {
  if (typeof env.NPM_PREFIX === 'string' && env.NPM_PREFIX.trim()) return env.NPM_PREFIX;
  if (platform === 'win32' && typeof env.APPDATA === 'string' && env.APPDATA.trim()) return path.join(env.APPDATA, 'npm');
  return '/usr/local';
}

function kokBetigi(kok, goreli) {
  const yol = path.join(kok, goreli);
  if (!fs.existsSync(yol)) throw new Error('Kök betiği bulunamadı: ' + goreli + ' (aranan: ' + yol + ')');
  return yol;
}

// Paket girdisi yoksa package.json bin alanına düşer; o da yoksa paket adı ve npm i -g ipucuyla Türkçe hata.
function npmBetigi(npmKok, paket, girdi) {
  const paketDizini = path.join(npmKok, 'node_modules', ...paket.split('/'));
  const girdiYolu = path.join(paketDizini, ...girdi.split('/'));
  if (fs.existsSync(girdiYolu)) return girdiYolu;
  let bin = '';
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(paketDizini, 'package.json'), 'utf8'));
    if (typeof manifest.bin === 'string') bin = path.join(paketDizini, ...manifest.bin.split('/'));
    else if (manifest.bin && typeof manifest.bin === 'object') {
      const deger = Object.hasOwn(manifest.bin, paket) ? manifest.bin[paket] : Object.values(manifest.bin)[0];
      if (typeof deger === 'string') bin = path.join(paketDizini, ...deger.split('/'));
    }
  } catch {
    bin = '';
  }
  if (bin && fs.existsSync(bin)) return bin;
  throw new Error('MCP npm paketi bulunamadı: ' + paket + ' (girdi: ' + girdi + '). Kurulum ipucu: npm i -g ' + paket);
}

// İkiliyi PATH, Node dizini ve bilinen yönetim dizinlerinde çözer; kurucu ikilileri için boş dönebilir.
function ikiliCoz(ad, secenekler, zorunlu) {
  const yol = komutYoluBul(ad, secenekler);
  if (yol) return yol;
  if (!zorunlu) return '';
  throw new Error('Komut çözülemedi: ' + ad + ' PATH\'te görünmüyor. Kurulum ipucu: aracı kurun ve dizinini PATH\'e ekleyin');
}

function tarifCoz(ad, { env, kok, platform, npmKok, secenekler }) {
  const sahip = KURUCU_SUNUCULARI.includes(ad) ? 'kurucu' : 'ajan-yaz';
  // secenekler.platform işletim sistemi platformudur (uzantı çözümü); baglam.platform ise ajan platformudur.
  const temel = { ad, zamanAsimiSn: ZAMAN_ASIMI_SN[ad], sahip };
  if (ad === 'serena') {
    return {
      ...temel,
      komut: ikiliCoz('serena', secenekler, true),
      args: ['start-mcp-server', '--context', SERENA_BAGLAMLARI[platform], '--project-from-cwd', '--agent-interface', 'tools', '--enable-web-dashboard', 'false', '--enable-gui-log-window', 'false'],
      env: { SERENA_USAGE_REPORTING: 'false' }
    };
  }
  if (ad === 'yerel-araclar') {
    return { ...temel, komut: process.execPath, args: [kokBetigi(kok, path.join('yerel', 'yerel-araclar.mjs'))], env: {} };
  }
  if (ad === 'fastsh') {
    const komut = ikiliCoz('fastsh', secenekler, false);
    return { ...temel, komut: komut || null, args: ['mcp'], env: {} };
  }
  if (ad === 'docling') {
    return { ...temel, komut: ikiliCoz('docling-mcp-server', secenekler, true), args: ['--transport', 'stdio'], env: { ...DOCLING_ORTAM } };
  }
  const tarif = NPM_TARIFLERI[ad];
  const betik = npmBetigi(npmKok, tarif.paket, tarif.girdi);
  const ekler = ad === 'context-mode' ? ['--agent', CONTEXT_MODE_AJANLARI[platform]] : tarif.ekler;
  return { ...temel, komut: process.execPath, args: [betik, ...ekler], env: {} };
}

// Tek sunucu tarifini çözer; bağlam ajan platformudur, komut çözümü işletim sistemi platformunu kullanır.
export function sunucuTarifiCoz(ad, { env = process.env, kok = varsayilanKok(), platform, osPlatform = process.platform } = {}) {
  if (!PLATFORM_ADLARI.includes(platform)) throw new Error('Bilinmeyen platform: ' + platform + ' (beklenen: ' + PLATFORM_ADLARI.join(', ') + ')');
  if (!SUNUCULAR.includes(ad)) throw new Error('Bilinmeyen MCP sunucusu: ' + ad);
  const npmKok = npmKoku(env, osPlatform);
  const secenekler = { env, kok, platform: osPlatform };
  return tarifCoz(ad, { env, kok, platform, npmKok, secenekler });
}

// { env, kok, platform } bağlamından SUNUCULAR listesindeki sunucuların mutlak komutlu tariflerini çözer; çözülemeyen komut Türkçe Error.
export function tarifleriCoz(baglam) {
  const tarifler = {};
  for (const ad of SUNUCULAR) tarifler[ad] = sunucuTarifiCoz(ad, baglam);
  return tarifler;
}

export function zcodeGirdisi(tarif) {
  const girdi = { type: 'stdio', command: tarif.komut, args: tarif.args };
  if (tarif.env && Object.keys(tarif.env).length) girdi.env = tarif.env;
  return { ...girdi, enabled: true, timeoutMs: tarif.zamanAsimiSn * 1000 };
}

export function antigravityGirdisi(tarif) {
  return { command: tarif.komut, args: tarif.args, env: tarif.env, disabled: false, timeoutSeconds: tarif.zamanAsimiSn };
}

export function opencodeGirdisi(tarif) {
  return {
    type: 'local',
    command: [tarif.komut, ...tarif.args],
    environment: tarif.env,
    disabled: false,
    protocol: 'legacy',
    timeout: { startup: tarif.zamanAsimiSn * 1000, catalog: tarif.zamanAsimiSn * 1000 }
  };
}

// ZCode kancaları: talimat + düzen kapısı + dört Serena grubu + kapanış denetçisi; matcher'ı olmayan gruplarda alan hiç konmaz.
export function zcodeKancalari(baglam) {
  const secenekler = { env: baglam.env, kok: baglam.kok, platform: process.platform };
  const serenaKanca = ikiliCoz('serena-hooks', secenekler, true);
  const talimatBetigi = kokBetigi(baglam.kok, path.join('yerel', 'yerel-araclar.mjs'));
  const kapanisBetigi = kokBetigi(baglam.kok, 'kapanis-denetle.mjs');
  const kanca = (komut, args) => ({ type: 'process', command: komut, args, timeoutMs: KANCA_ZAMAN_ASIMI_MS });
  const serenaGrubu = (eylem, matcher) => {
    const grup = { hooks: [kanca(serenaKanca, [eylem, '--client', 'zcode'])] };
    if (matcher) grup.matcher = matcher;
    return grup;
  };
  return {
    SessionStart: [{ matcher: TALIMAT_ESLESME, hooks: [kanca(process.execPath, [talimatBetigi, '--talimat'])] }, serenaGrubu('activate')],
    PreToolUse: [{ matcher: DUZEN_ESLESME, hooks: [kanca(process.execPath, [talimatBetigi, '--duzen-kapisi'])] }, serenaGrubu('remind', 'Read|Bash')],
    PostToolUse: [serenaGrubu('reset', '^mcp__serena__.*$')],
    Stop: [serenaGrubu('cleanup'), { hooks: [kanca(process.execPath, [kapanisBetigi])] }]
  };
}

// Antigravity PreToolUse cwd kancası eşleşmesi: lazy call_mcp_tool ve eager mcp_<sunucu>_<araç> çağrılarını kapsar (resmî docs/hooks matcher örneği).
export const AG_CWD_ESLESME = 'call_mcp_tool|mcp_.*';

// Antigravity kancaları: kapanış denetçisi (Stop), fastsh cwd kancası (PreToolUse) ve talimat/öğrenme enjeksiyonu (SessionStart).
export function antigravityKancalari(baglam) {
  const komutSatiri = '"' + process.execPath + '" "' + kokBetigi(baglam.kok, path.join('kapanis-denetle.mjs')) + '"';
  const cwdKomutSatiri = '"' + process.execPath + '" "' + kokBetigi(baglam.kok, path.join('yerel', 'ag-kancasi.mjs')) + '"';
  const talimatKomutSatiri = '"' + process.execPath + '" "' + kokBetigi(baglam.kok, path.join('yerel', 'yerel-araclar.mjs')) + '" --talimat';
  return {
    'agents-tr-kapanis': { Stop: [{ type: 'command', command: komutSatiri }] },
    'agents-tr-cwd': { PreToolUse: [{ matcher: AG_CWD_ESLESME, hooks: [{ type: 'command', command: cwdKomutSatiri, timeout: 5 }] }] },
    'agents-tr-talimat': { SessionStart: [{ type: 'command', command: talimatKomutSatiri, timeout: 5 }] }
  };
}

// Talimat dosyasının İngilizce bölüm gövdesini işaretli kural bloğuna çevirir; gövde "## Tool order" başlığıyla birlikte alınır.
export function kuralBlokMetni(talimatYolu) {
  let ham;
  try {
    ham = fs.readFileSync(talimatYolu, 'utf8');
  } catch {
    throw new Error('Talimat dosyası okunamadı: ' + talimatYolu);
  }
  const dizi = ham.replace(/\r\n?/g, '\n').split('\n');
  const baslangic = dizi.indexOf(INGILIZCE_BOLUM);
  if (baslangic < 0) throw new Error('Talimat dosyasında "' + INGILIZCE_BOLUM + '" bölümü yok: ' + talimatYolu);
  const govde = [];
  for (let i = baslangic + 1; i < dizi.length; i++) {
    const satir = dizi[i];
    if (satir.startsWith('## ') && satir !== BLOK_BASLIGI) break;
    govde.push(satir);
  }
  const kirpik = govde.join('\n').trim();
  if (!kirpik.includes(BLOK_BASLIGI)) throw new Error('Talimat dosyasının İngilizce bölümünde "' + BLOK_BASLIGI + '" başlığı yok: ' + talimatYolu);
  const [bas, son] = BLOK_ISARETLERI['agents-tr:tools'];
  return bas + '\n' + kirpik + '\n' + son;
}
