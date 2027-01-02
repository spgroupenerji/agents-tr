import { readFileSync, readdirSync, statSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join, dirname, basename, isAbsolute, resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { icerikleriUret, PAKET_DOSYALARI, EK_HAM_DOSYALAR, SITE_EK_DOSYALAR } from './llms-uret.mjs';
import { configDogrula } from './tarayici/cekirdek.mjs';
import { aracKomutu } from './yerel/yerel-cekirdek.mjs';
import { kancaCiktisi, talimatMetni, talimatYinelemeHatasi } from './yerel/yerel-araclar.mjs';
import { katalogOku, paketCakismalari } from './proje-kur.mjs';
import { manifestPaketOku } from './skills-yukle.mjs';
import { manifestDogrula } from './kurulum.mjs';
import { bolumleriOku } from './cli-proje.mjs';
import { TURKIYE_OFSET_MS } from './surum.mjs';
import { AG_CWD_ESLESME, PLATFORM_ADLARI, PLATFORM_YOLLARI, kuralBlokMetni, TALIMAT_ESLESME } from './mcp-tarifleri.mjs';
import { ANTIGRAVITY_KURAL_SINIRI_BAYT, antigravityKuralBirlestir, kuralDosyasiAyrist } from './kural-sozlesme.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const DAMGA_DESENI = /^version:\s*"(.+)"$/m;
const DAMGA_PARCALARI = /^v(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/;
const ILK_YIL = 2026;
// Damga yalnızca frontmatter bloğunda aranır; gövdedeki rastgele version satırı sayılmaz.
function frontmatterDamgasi(metin) {
  if (!metin.startsWith('---')) return null;
  const son = metin.indexOf('\n---', 3);
  const blok = son >= 0 ? metin.slice(0, son) : metin;
  const m = blok.match(DAMGA_DESENI);
  return m ? m[1] : null;
}
const URL_DESENI = /https?:\/\/[^\s)\]]+/g;
const DEPO_ADRESI = 'https://github.com/spgroupenerji/agents-tr';
const YAPI_BASLIGI = '## Repo Yapısı';
const ANAYASA_YASAK_ARACLAR = ['codegraph', 'gitnexus', 'graphify', 'trail-code', 'ripwire', 'serena', 'trace-mcp', 'context-mode', 'claude-mem', 'context7', 'chrome-devtools'];
const KAPSAM_DISI_MCP = ['trace-mcp', 'trace', 'claude-mem', 'graft', 'codegraph', 'gitnexus', 'graphify', 'rea', 'plannotator', 'strix', 'geo-mcp', 'geo-optimizer', 'mcp-gsc', 'craft-anything'];
// Global envanterdeki MCP adları (çekirdek + onaylanabilir opsiyonel); dışındakiler karar bekleyen adaydır, otomatik silinmez.
const ENVANTER_MCP = ['context7', 'context-mode', 'serena', 'yerel-araclar', 'docling', 'officecli', 'fastsh'];
const EKLENTI_YOLU = /(?:^|[\\/])(?:plugins?|extensions)[\\/]/i;
// Kanca denetimi ad yasaklaması değil izin tablosudur (design §5.2/§8.3): (olay, araç, eşleşme, argüman) tablosu.
const CM_ESLESME = '^(Bash|Read|Grep|WebFetch|Write|Edit|NotebookEdit|mcp__context-mode__ctx_.*)$';
const PROCESS_KANCA_ALANLARI = ['type', 'command', 'args', 'timeoutMs', 'statusMessage'];
const COMMAND_KANCA_ALANLARI = ['type', 'command', 'shell', 'timeout', 'timeoutMs', 'statusMessage', 'async'];
const HOOKS_UST_ALANLARI = ['enabled', 'timeoutMs', 'maxOutputBytes', 'events'];
const ZCODE_HOOK_OLAYLARI = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PermissionRequest', 'PostToolUse', 'PostToolUseFailure', 'Stop'];
const YONETILEN_KANCA_ADLARI = ['context-mode', 'serena', 'fastsh', 'yerel-araclar', 'kapanis-denetle', 'trail', 'ripwire', 'docling', 'officecli', 'context7'];
const KANCA_IZIN_TABLOLARI = Object.freeze({
  ZCode: Object.freeze({
    'context-mode': Object.freeze({ olaylar: Object.freeze(['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse']) }),
    fastsh: Object.freeze({ olaylar: Object.freeze(['PreToolUse']), eslesme: Object.freeze({ PreToolUse: 'Bash' }), args: Object.freeze(['hook', 'zcode']) }),
    serena: Object.freeze({
      olaylar: Object.freeze(['SessionStart', 'PreToolUse', 'PostToolUse', 'Stop']),
      eslesme: Object.freeze({ PreToolUse: 'Read|Bash', PostToolUse: '^mcp__serena__.*$' }),
      eylemler: Object.freeze({ SessionStart: 'activate', PreToolUse: 'remind', PostToolUse: 'reset', Stop: 'cleanup' })
    }),
    kopru: Object.freeze({ olaylar: Object.freeze(['SessionStart', 'PreToolUse']) }),
    kapanis: Object.freeze({ olaylar: Object.freeze(['Stop']) })
  }),
  Antigravity: Object.freeze({
    fastsh: Object.freeze({ olaylar: Object.freeze(['PreToolUse']), eslesme: Object.freeze({ PreToolUse: 'run_command' }), args: Object.freeze(['hook', 'antigravity']) }),
    agcwd: Object.freeze({ olaylar: Object.freeze(['PreToolUse']), eslesme: Object.freeze({ PreToolUse: AG_CWD_ESLESME }) }),
    kopru: Object.freeze({ olaylar: Object.freeze(['SessionStart']) }),
    kapanis: Object.freeze({ olaylar: Object.freeze(['Stop']) })
  })
});
// Kural dosyası sözleşmesi (design §5.4): önek = AGENTS-en.md baytları, ardından yalnız izinli yönetilen bloklar.
const KURAL_DOSYA_GORELI = { zcode: ['.zcode', 'AGENTS.md'], antigravity: ['.gemini', 'AGENTS.md'], opencode: ['.config', 'opencode', 'AGENTS.md'] };
const KURAL_IZINLI_BLOKLAR = { zcode: ['agents-tr:tools', 'fastsh'], antigravity: ['agents-tr:tools'], opencode: ['agents-tr:tools', 'fastsh'] };
const PLATFORM_ANAHTARI = { ZCode: 'zcode', Antigravity: 'antigravity', OpenCode: 'opencode' };
const komutParcalari = (komut) => [...String(komut || '').matchAll(/"([^"]+)"|(\S+)/g)].map((m) => m[1] || m[2]);
const komutTabani = (yol) => basename(String(yol || '')).toLowerCase();
// Antigravity yönetilen kanca sınıflarının biçim kuralları: komut türü, parça sayısı, yorumlayıcı ve betik yolu, eşleşme.
const ANTIGRAVITY_KANCA_BETIGI = Object.freeze({ agcwd: 'ag-kancasi.mjs', kopru: 'yerel-araclar.mjs', kapanis: 'kapanis-denetle.mjs' });
const ANTIGRAVITY_KANCA_ETIKETI = Object.freeze({ fastsh: 'fastsh', agcwd: 'cwd', kopru: 'talimat', kapanis: 'kapanış' });
function antigravityKancaGecerliMi(sinif, kanca, parcalar, eslesme, kural, olay) {
  if (kanca.type !== 'command') return false;
  if (sinif === 'fastsh') {
    return parcalar.length === 3 && isAbsolute(parcalar[0]) && /^fastsh(\.exe)?$/i.test(komutTabani(parcalar[0])) && parcalar[1] === 'hook' && parcalar[2] === 'antigravity' && eslesme === kural.eslesme[olay];
  }
  const betik = parcalar.find((p) => komutTabani(p) === ANTIGRAVITY_KANCA_BETIGI[sinif]);
  if (!betik || !isAbsolute(betik)) return false;
  if (sinif === 'agcwd') return parcalar.length === 2 && isAbsolute(parcalar[0]) && eslesme === kural.eslesme[olay];
  if (sinif === 'kopru') return parcalar.length === 3 && isAbsolute(parcalar[0]) && parcalar[2] === '--talimat';
  return true;
}
// ZCode'un sunucu şeması katıdır: listede olmayan bir alan sunucunun tamamının yüklenmesini engeller (resmî diagnosing-mcp becerisi, 2026-11-29).
const ZCODE_IZINLI_ALANLAR = ['type', 'command', 'args', 'cwd', 'env', 'enabled', 'timeoutMs', 'url', 'headers'];
const ANAYASA_KARAKTER_SINIRI = 24000;
const KOPRU_DOSYALARI = ['yerel/yerel-araclar.mjs', 'yerel/yerel-cekirdek.mjs', 'yerel/araclar.mjs', 'tarayici/komut.mjs', 'tarayici/disarida.mjs', 'tarayici/cekirdek.mjs', 'tarayici/tarayici.mjs', 'serena-proje.mjs', 'beceri-uyarla.mjs', 'yerel/serena-sabitleri.mjs', 'surum.mjs'];
const BECERI_KOKLERI = [
  ['.agents/skills', 'kanonik (ZCode/DSH/OpenCode/Antigravity/Qoder)'],
  ['.gemini/config/skills', 'Antigravity eklenti'],
  ['.zcode/skills', 'ZCode ek'],
  ['.dsh/skills', 'DSH ek'],
  ['.config/opencode/skills', 'OpenCode ek'],
  ['.qoder/skills', 'Qoder uyumluluk'],
  ['.workbuddy/skills', 'WorkBuddy bağlantı'],
  ['.codebuddy/skills', 'WorkBuddy eski CLI'],
  ['.copilot/skills', 'VS Code'],
  ['.cline/skills', 'Cline'],
  ['.codex/skills', 'Codex'],
  ['.gemini/skills', 'Gemini CLI']
];
// Sürüme bağlı istisnalar: context-mode 2.2.4 kaynağı antigravity'yi UNSUPPORTED_HOSTS içinde tutuyor (2026-12-03 canlı stdio probe).
const SUNUCU_AJAN_KURALLARI = {
  'context-mode': { yasak: ['antigravity'], kaynak: 'context-mode 2.2.4 UNSUPPORTED_HOSTS' }
};
const CANLI_SUNUCULAR = ['yerel-araclar', 'context-mode', 'serena'];
// Şema maliyeti yüksek sunucular: tam şema her istekte gönderildiğinde bağlamı en çok bunlar şişirir.
const AGIR_MCP_SUNUCULARI = ['docling', 'serena'];
const JSON_CIKTISI = process.argv.includes('--json');
const SIKI = process.argv.includes('--siki');
const SEMA = process.argv.includes('--sema');
const MASKESIZ = process.argv.includes('--maskesiz');
const AJANLAR_KIP = process.argv.includes('--ajanlar');
// --platform <a1,a2>: yapılandırma denetimleri yalnız seçilen platformlarda koşar; boşsa eski davranış (algılanan tüm platformlar).
function platformSecimiOku() {
  const i = process.argv.indexOf('--platform');
  if (i < 0) return [];
  return String(process.argv[i + 1] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}
const SECILI_PLATFORMLAR = AJANLAR_KIP ? [] : platformSecimiOku();
if (SECILI_PLATFORMLAR.length) {
  const bilinmeyen = SECILI_PLATFORMLAR.filter((a) => !PLATFORM_ADLARI.includes(a));
  if (bilinmeyen.length) {
    console.error('Bilinmeyen platform: ' + bilinmeyen.join(', ') + ' (geçerli: ' + PLATFORM_ADLARI.join(', ') + ')');
    process.exit(1);
  }
}
const hatalar = [];
const rapor = { platformlar: [], kuralDosyalari: [], kapsamDisi: [], ajanlar: null, tarayici: null, beceri: [], kopru: [], canli: [], sema: [], semaToplam: null, temizlik: { adaylar: [], korunanlar: [] }, hatalar, uyarilar: [] };
// Yol maskeleme (D-09): metin çıktısı ve --json hata/uyarı dizelerinde kullanıcı dizinleri %… biçiminde gizlenir; --maskesiz kapatır.
const EV_YOLU = homedir();
const YEREL_APPDATA_YOLU = typeof process.env.LOCALAPPDATA === 'string' ? process.env.LOCALAPPDATA : '';
const APPDATA_YOLU = typeof process.env.APPDATA === 'string' ? process.env.APPDATA : '';
const MASKE_ESLESMELERI = [[YEREL_APPDATA_YOLU, '%LOCALAPPDATA%'], [APPDATA_YOLU, '%APPDATA%'], [EV_YOLU, '%USERPROFILE%']]
  .filter(([yol]) => yol && yol.length > 3)
  .sort((a, b) => b[0].length - a[0].length);
function maskele(metin) {
  if (MASKESIZ) return String(metin);
  let s = String(metin);
  for (const [yol, etiket] of MASKE_ESLESMELERI) s = s.replace(new RegExp(yol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), etiket);
  return s;
}
const hata = (m) => hatalar.push(maskele(m));
const yaz = (m) => { if (!JSON_CIKTISI) console.log(maskele(m)); };
const uyar = (m) => { rapor.uyarilar.push(maskele(m)); if (!JSON_CIKTISI) console.log('UYARI ' + maskele(m)); };
const oku = (p) => readFileSync(join(KOK, p), 'utf8');

// Gizli sızıntı taraması: izlenen metin dosyalarında yüksek güvenli kalıplar aranır; bulunan değer loglanmaz.
// Test fikstürleri kasıtlı sahte token'lar taşıdığı için `araclar/test/` taranmaz.
const GIZLI_DESENLERI = Object.freeze([
  ['GitHub token', /\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})\b/],
  ['API anahtarı (sk-)', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['AWS erişim anahtarı', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['Google API anahtarı', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Özel anahtar', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['Authorization Bearer', /\bAuthorization\s*[:=]\s*["']?Bearer\s+[A-Za-z0-9._~+/-]{20,}/i]
]);
const GIZLI_TARAMA_DISI = Object.freeze(['araclar/test/']);
function gizliTara() {
  if (!existsSync(join(KOK, '.git'))) return;
  let liste;
  try { liste = execFileSync('git', ['ls-files', '-z'], { cwd: KOK, encoding: 'buffer' }).toString('utf8').split('\0').filter(Boolean); }
  catch (e) { hata('Gizli tarama: git ls-files çalışmadı: ' + (e instanceof Error ? e.message : String(e))); return; }
  for (const goreli of liste) {
    if (GIZLI_TARAMA_DISI.some((p) => goreli === p.replace(/\/$/, '') || goreli.startsWith(p))) continue;
    const tam = join(KOK, goreli);
    let st;
    try { st = statSync(tam); } catch { continue; }
    if (!st.isFile() || st.size > 2 * 1024 * 1024) continue;
    let icerik;
    try { icerik = readFileSync(tam); } catch { continue; }
    if (icerik.includes(0)) continue;
    const metin = icerik.toString('utf8');
    for (const [ad, desen] of GIZLI_DESENLERI) {
      if (desen.test(metin)) hata('Olası gizli sızıntı: ' + goreli + ' (' + ad + ')');
    }
  }
}

// Tek tespit işlevi (design §5.6.5): dizin + çalıştırılabilir kanıtıyla kurulu ajan listesi.
function platformTespiti(ev) {
  const yerelAppData = YEREL_APPDATA_YOLU.trim() ? YEREL_APPDATA_YOLU : join(ev, 'AppData', 'Local');
  const adaylar = [
    { platform: 'zcode', kanitlar: [[join(ev, '.zcode', 'cli', 'config.json'), '.zcode/cli/config.json'], [join(ev, '.zcode'), '.zcode']] },
    { platform: 'antigravity', kanitlar: [[join(yerelAppData, 'Programs', 'antigravity'), 'Programs/antigravity'], [join(ev, '.gemini', 'config', 'mcp_config.json'), '.gemini/config/mcp_config.json']] },
    { platform: 'opencode', kanitlar: [[join(yerelAppData, 'Programs', 'ai.opencode.desktop', 'opencode-cli.exe'), 'Programs/ai.opencode.desktop/opencode-cli.exe'], [join(ev, '.config', 'opencode', 'opencode.json'), '.config/opencode/opencode.json'], [join(ev, '.config', 'opencode', 'opencode.jsonc'), '.config/opencode/opencode.jsonc']] },
    { platform: 'vscode', kanitlar: [[join(yerelAppData, 'Programs', 'Microsoft VS Code', 'bin', 'copilot-shim', 'copilot.exe'), 'Programs/Microsoft VS Code/bin/copilot-shim/copilot.exe']] }
  ];
  return adaylar.map(({ platform, kanitlar }) => {
    const bulunan = kanitlar.find(([y]) => existsSync(y));
    return { platform, kurulu: !!bulunan, kanit: bulunan ? bulunan[1] : '' };
  });
}

// --ajanlar: salt okunur kurulu ajan listesi (A-06); başka denetim koşmaz, çıkış 0.
if (AJANLAR_KIP) {
  rapor.ajanlar = platformTespiti(EV_YOLU);
  if (JSON_CIKTISI) console.log(JSON.stringify(rapor, null, 2));
  else {
    yaz('Ajan\tKurulu\tKanıt');
    for (const a of rapor.ajanlar) yaz(a.platform + '\t' + (a.kurulu ? 'evet' : 'hayır') + '\t' + (a.kanit || '-'));
  }
  process.exit(0);
}

const mdDosyalari = [];
// İzlenmeyen `md/` kullanıcı defteri denetim kapsamı dışındadır.
// Tarama git izlenen dosyalara dayanır; ignored artefakt (graft/ vb.) sonucu değiştirmez.
function tara(dir) {
  for (const ad of readdirSync(join(KOK, dir))) {
    if (ad.startsWith('.') || ad === '_site' || ad === 'node_modules' || ad === 'md') continue;
    const goreli = dir ? dir + '/' + ad : ad;
    if (statSync(join(KOK, goreli)).isDirectory()) tara(goreli);
    else if (ad.endsWith('.md')) mdDosyalari.push(goreli);
  }
}
try {
  const izlenen = execFileSync('git', ['ls-files', '--cached', '--', '*.md'], { cwd: KOK, encoding: 'utf8' }).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (izlenen.length) mdDosyalari.push(...izlenen.filter((d) => !d.startsWith('md/')));
  else tara('');
} catch { tara(''); }

// Klon bütünlüğü: izlenen her dosya çalışma ağacında var mı; kısmi/sparse klon eksik dosyayla yakalanır.
function klonButunlugu() {
  if (!existsSync(join(KOK, '.git'))) return;
  let liste;
  try { liste = execFileSync('git', ['ls-files', '--cached'], { cwd: KOK, encoding: 'utf8' }); }
  catch (e) { hata('Klon bütünlüğü: git ls-files çalışmadı: ' + (e instanceof Error ? e.message : String(e))); return; }
  const eksik = liste.split(/\r?\n/).map((s) => s.trim()).filter((p) => p && !existsSync(join(KOK, p)));
  if (eksik.length) hata('Klon eksik dosya (' + eksik.length + '): ' + eksik.slice(0, 5).join(', '));
}
klonButunlugu();

const readme = oku('README.md');
const satirlar = readme.split(/\r?\n/);

if (existsSync(join(KOK, 'AGENTS.md'))) hata('Repo kökünde AGENTS.md olmamalı (araç çakışması)');

// Damga vYYYYMMDDHHMM biçiminde ve gerçek bir tarih/saat olmalı.
function damgaGecerliMi(damga) {
  const m = damga.match(DAMGA_PARCALARI);
  if (!m) return false;
  const [yil, ay, gun, saat, dakika] = m.slice(1).map(Number);
  return yil >= ILK_YIL && ay >= 1 && ay <= 12 && gun >= 1 && new Date(Date.UTC(yil, ay, 0)).getUTCDate() >= gun && saat <= 23 && dakika <= 59;
}

for (const d of mdDosyalari) {
  if (d === 'docs/README.md' || d.startsWith('docs/kararlar/')) continue;
  const metin = oku(d);
  if (!metin.startsWith('---')) {
    hata('Frontmatter yok (her belge frontmatter ile başlamalı): ' + d);
    continue;
  }
  const damga = frontmatterDamgasi(metin);
  if (!damga) {
    hata('Frontmatter sürüm damgası yok: ' + d);
    continue;
  }
  if (!damgaGecerliMi(damga)) hata('Geçersiz sürüm damgası: ' + d + ' -> ' + damga);
  else {
    const mp = damga.match(DAMGA_PARCALARI);
    const damgaTarihi = Date.UTC(Number(mp[1]), Number(mp[2]) - 1, Number(mp[3]), Number(mp[4]), Number(mp[5])) - TURKIYE_OFSET_MS;
    if (damgaTarihi > Date.now() + 24 * 60 * 60 * 1000) hata('Gelecek tarihli sürüm damgası: ' + d + ' -> ' + damga);
  }
  const anahtar = d === 'README.md' ? 'README.md' : d.endsWith('/README.md') ? d.slice(0, d.length - 9) : d;
  // Katalog satırı düz metin geçişiyle değil bağlantı hedefiyle bulunur (Birleşim satırındaki aynı dosya adı metni yanlış satırı seçtirmesin).
  const anahtarTaban = anahtar.replace(/\/+$/, '');
  const satir = satirlar.find((s) => s.startsWith('|') && (s.includes('](' + anahtarTaban + ')') || s.includes('](' + anahtarTaban + '/)') || s.includes('](' + anahtarTaban + '/README.md)')));
  const hucreler = satir ? satir.split('|') : [];
  const surumHucresi = hucreler.length > 2 ? hucreler[2].trim() : '';
  if (!satir || surumHucresi !== damga) hata('Katalog satırı eksik veya damga farklı: ' + anahtar + ' -> ' + damga);
  try {
    if (!execFileSync('git', ['tag', '--list', damga], { cwd: KOK }).toString().trim()) hata('Release tag eksik: ' + damga);
  } catch {
    hata('git tag kontrolü çalışmadı: ' + damga);
  }
}

// README'deki Repo Yapısı tablosu, izlenen her dosyayı ya dosya yoluyla ya da üst diziniyle listeler.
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
  if (!existsSync(join(KOK, '.git'))) return;
  let izlenen;
  try { izlenen = execFileSync('git', ['ls-files'], { cwd: KOK, encoding: 'utf8' }).split('\n').filter(Boolean); }
  catch (e) { hata('git ls-files çalışmadı: ' + (e instanceof Error ? e.message : String(e))); return; }
  for (const dosya of izlenen) {
    if (!hucreler.some((h) => h === dosya || (h.endsWith('/') && dosya.startsWith(h)))) hata('Repo Yapısı tablosunda eksik dosya: ' + dosya);
  }
}
yapiDenetle();

// Hayalet katalog satırı denetimi (ters yön): katalogdaki her göreceli hedef var olmalı.
{
  const bas = satirlar.findIndex((s) => s.startsWith('## Belge Kataloğu') || s.startsWith('## Belge katalogu'));
  if (bas >= 0) {
    for (const s of satirlar.slice(bas + 1)) {
      if (s.startsWith('## ')) break;
      if (!s.startsWith('|')) continue;
      for (const m of s.matchAll(/\]\(([^)]+)\)/g)) {
        const hedef = m[1].split('#')[0];
        if (/^(https?:\/\/|mailto:)/.test(hedef) || !hedef) continue;
        if (!existsSync(join(KOK, hedef))) hata('Katalogda olmayan hedef: ' + hedef);
      }
    }
  }
}

// Envanter sözleşmesi: kurulum sütunu tarihli örnektir; yüzen @latest ve izinsiz literal sürüm yasaktır.
// 01 envanteri yalnız çekirdek/çekirdek-windows taşır; opsiyonel küme 02-opsiyoneller/envanter.md ve 02 README ile birebir eşleşir.
const ENVANTER_KAPSAMLARI_01 = ['çekirdek', 'çekirdek-windows'];
const ENVANTER_KAPSAMLARI_02 = ['opsiyonel'];
const ENVANTER_YONTEMLERI = ['npm-global', 'uv-tool', 'pipx', 'release-binary', 'git-clone', 'skill-git', 'skill-npx', 'plugin-market', 'mcp-remote', 'mcp-local', 'library', 'site', 'veri', 'kopya'];
const ENVANTER_KONUMLARI = ['paylaşımlı', 'platform', 'proje'];
function envanterSatirDenetle(satir, i, dosyaEtiketi, izinliKapsamlar, pinli, gorulenNo) {
  if (!satir.startsWith('| ') || !satir.endsWith(' |')) return null;
  const h = satir.split('|');
  if (h.length < 10) return null;
  const arac = h[2].toLowerCase();
  if (arac.trim() === 'araç' || /^-+$/.test(arac.trim())) return null;
  if (h.length !== 11) { hata(dosyaEtiketi + ' sütun sayısı bozuk (11 olmalı): satır ' + (i + 1) + ' -> ' + h[2].trim()); return null; }
  const no = h[1].trim();
  if (no && !/^\d+$/.test(no)) hata(dosyaEtiketi + ' geçersiz sıra numarası: satır ' + (i + 1) + ' -> ' + no);
  else if (no) { if (gorulenNo.has(no)) hata(dosyaEtiketi + ' yinelenen sıra numarası: ' + no); gorulenNo.add(no); }
  for (const yontem of h[5].split(',').map((s) => s.trim()).filter(Boolean)) {
    if (!ENVANTER_YONTEMLERI.includes(yontem)) hata(dosyaEtiketi + ' geçersiz yöntem: satır ' + (i + 1) + ' -> ' + yontem);
  }
  if (!ENVANTER_KONUMLARI.includes(h[6].trim())) hata(dosyaEtiketi + ' geçersiz konum: satır ' + (i + 1) + ' -> ' + h[6].trim());
  if (/@latest/.test(satir)) hata(dosyaEtiketi + ' yüzen @latest: satır ' + (i + 1) + ' -> ' + h[2].trim());
  const tamAd = arac.trim();
  const muaf = pinli.some((pp) => tamAd === pp || tamAd.startsWith(pp + ' '));
  if (!muaf && /(?:@|==|>=|~=|@v)\d+(?:\.\d+)*/.test(h[7])) hata(dosyaEtiketi + ' izinsiz literal sürüm: satır ' + (i + 1) + ' -> ' + h[2].trim());
  if (/git\+https:\/\//.test(h[7]) && !/@[0-9a-f]{7,40}\b|@v?\d/.test(h[7])) hata(dosyaEtiketi + ' sürümsüz git+ adresi: satır ' + (i + 1) + ' -> ' + h[2].trim());
  const kaps = h[9].trim();
  if (!izinliKapsamlar.includes(kaps)) hata(dosyaEtiketi + ' geçersiz kapsam: satır ' + (i + 1) + ' -> ' + (kaps || '(boş)'));
  return h;
}
function envanterSozlesmeDenetle() {
  const yol = join(KOK, '01-yuklenecekler', 'envanter.md');
  if (!existsSync(yol)) { hata('Envanter bulunamadı: 01-yuklenecekler/envanter.md'); return; }
  const windows = new Set();
  const gorulenNo = new Set();
  readFileSync(yol, 'utf8').split(/\r?\n/).forEach((satir, i) => {
    const h = envanterSatirDenetle(satir, i, '01 envanterinde', ENVANTER_KAPSAMLARI_01, ['serena', 'ripwire'], gorulenNo);
    if (h && h[9].trim() === 'çekirdek-windows') windows.add(h[3].trim());
  });
  const winBolum = oku('01-yuklenecekler/README.md').split(/^## /m).find((b) => b.startsWith('İşletim sistemine özgü'));
  if (!winBolum) hata('01 README içinde "## İşletim sistemine özgü" bölümü yok');
  else {
    const readmeWindows = new Set((winBolum.match(URL_DESENI) || []).map((u) => u.replace(/[.,;)]+$/, '')));
    for (const u of windows) if (!readmeWindows.has(u)) hata('Windows envanter satırı README bölümünde yok: ' + u);
    for (const u of readmeWindows) if (!windows.has(u)) hata('README Windows bağlantısı envanterde çekirdek-windows değil: ' + u);
  }
}
envanterSozlesmeDenetle();

function opsiyonelEnvanterDenetle() {
  const yol = join(KOK, '02-opsiyoneller', 'envanter.md');
  if (!existsSync(yol)) { hata('Opsiyonel envanter bulunamadı: 02-opsiyoneller/envanter.md'); return; }
  const gorulenNo = new Set();
  const envanterUrller = new Set();
  readFileSync(yol, 'utf8').split(/\r?\n/).forEach((satir, i) => {
    const h = envanterSatirDenetle(satir, i, 'Opsiyonel envanterde', ENVANTER_KAPSAMLARI_02, [], gorulenNo);
    if (!h) return;
    const url = h[3].trim();
    if (!/^https?:\/\//.test(url)) hata('Opsiyonel envanterde geçersiz bağlantı: satır ' + (i + 1));
    else envanterUrller.add(url);
  });
  const readme = oku('02-opsiyoneller/README.md');
  const readmeUrller = new Set((readme.match(URL_DESENI) || []).map((u) => u.replace(/[.,;)]+$/, '')));
  if (!envanterUrller.size) hata('02-opsiyoneller/envanter.md opsiyonel satır içermiyor');
  for (const u of envanterUrller) if (!readmeUrller.has(u)) hata('Opsiyonel envanter satırı 02-opsiyoneller/README.md içinde yok: ' + u);
  for (const u of readmeUrller) if (!envanterUrller.has(u)) hata('02-opsiyoneller/README.md bağlantısı envanterde yok: ' + u);
  for (const ifade of ['hepsini kur', 'hiçbirini kurma', 'seçimli kur']) {
    if (!readme.includes(ifade)) hata('02-opsiyoneller/README.md üç seçenekli kurulum kuralını taşımıyor: ' + ifade);
  }
}
opsiyonelEnvanterDenetle();

// 01 çekirdek kataloğu ile referans havuzu aynı bağlantıyı taşımaz.
function havuzDenetle() {
  const urller = (dosya) => (oku(dosya).match(URL_DESENI) || []).map((u) => u.replace(/[.,;)]+$/, ''));
  const k01 = new Set(urller('01-yuklenecekler/README.md'));
  const k12 = new Set(urller('alternatifler/README.md'));
  for (const u of k01) if (k12.has(u)) hata('01-yuklenecekler ve alternatifler aynı bağlantıyı içeriyor: ' + u);
}
havuzDenetle();

// Proje kataloğu sözleşmesi: kapsam ve strateji kapalı listede; yüzen @latest yasak.
const PROJE_KAPSAM = ['proje', 'makine', 'proje+makine', 'site'];
const PROJE_STRATEJI = ['skill-paketi', 'proje-kur', 'python-venv', 'python-mcp', 'node-proje', 'node-mcp', 'ikili', 'kutuphane', 'veri', 'makine', 'site', 'proje-kopya', 'kurulmaz', 'elle kurulum'];
// Proje dizinleri bölüm kayıt defterinden türetilir; ikinci liste tutulmaz (numara, dizin, ad ve paket tek yerde).
let PROJE_DIZINLERI = [];
let PROJE_BOLUMLERI = [];
try { PROJE_BOLUMLERI = bolumleriOku().bolumler; PROJE_DIZINLERI = PROJE_BOLUMLERI.map((b) => b.dizin); } catch (e) { hata('bölüm kayıt defteri: ' + (e instanceof Error ? e.message : String(e))); }
// Repo kökü: /tree/ ve /blob/ yolu köke indirgenir, büyük/küçük harf yok sayılır (sınıflandırmanın eşleme anahtarı).
const repoKoku = (u) => {
  let s = String(u || '').trim().toLowerCase().replace(/\/+$/, '').replace(/\.git$/, '');
  const agac = s.indexOf('/tree/'); if (agac > 0) s = s.slice(0, agac);
  const govde = s.indexOf('/blob/'); if (govde > 0) s = s.slice(0, govde);
  return s;
};
// Katalog kümesi: kayıt repoları (kayıt ve adım repoları) ve dışlanan repoları; şema hatası projeKurKatalogDenetle'de raporlanır, küme boş kalır.
function katalogKumesi() {
  const kume = { kayitRepolar: new Set(), dislananRepolar: new Set(), katalog: null };
  try {
    kume.katalog = katalogOku(join(KOK, 'araclar', 'proje-kur', 'katalog.json'));
    for (const kayit of kume.katalog.kayitlar) {
      if (kayit.repo) kume.kayitRepolar.add(repoKoku(kayit.repo));
      for (const adim of kayit.adimlar || []) if (adim.repo) kume.kayitRepolar.add(repoKoku(adim.repo));
    }
    for (const kayit of kume.katalog.dislananlar || []) kume.dislananRepolar.add(repoKoku(kayit.repo));
  } catch { /* şema hatası projeKurKatalogDenetle'de raporlanır */ }
  return kume;
}
// Paket kümesi: manifest adları ve kaynak repoları; bozuk manifest ayrıca raporlanır.
function paketKumesi() {
  const kume = { paketRepolar: new Set(), paketAdlari: new Set() };
  const paketKoku = join(KOK, 'araclar', 'proje-kur', 'paketler');
  if (!existsSync(paketKoku)) return kume;
  for (const ad of readdirSync(paketKoku).filter((a) => a.endsWith('.json'))) {
    kume.paketAdlari.add(ad.slice(0, -5));
    try {
      const veri = JSON.parse(readFileSync(join(paketKoku, ad), 'utf8'));
      for (const kaynak of veri.kaynaklar || []) if (kaynak.repo) kume.paketRepolar.add(repoKoku(kaynak.repo));
    } catch { /* manifest hatası ayrıca raporlanır */ }
  }
  return kume;
}
// Sınıflandırma kümeleri: katalog kayıtları, bölüm paketleri ve gerekçeli dışlananlar (README tablosu satırları bunlarla eşleşir).
function siniflandirmaKumeleri() {
  return { ...katalogKumesi(), ...paketKumesi() };
}
// Tablo satırının kapsam ve strateji hücrelerini denetler; stratejiler `+` ile ayrılır, parantez açıklaması ayıklanır.
function stratejileriDenetle(dizin, satir, i, ad, kapsam) {
  const stratejiler = satir.split('|')[5].split('+').map((s) => s.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase()).filter(Boolean);
  if (/@latest/.test(satir)) hata('proje kataloğunda yüzen @latest: satır ' + (i + 1) + ' -> ' + ad);
  if (!PROJE_KAPSAM.includes(kapsam)) hata('proje kataloğunda geçersiz kapsam: satır ' + (i + 1) + ' -> ' + kapsam);
  if (!stratejiler.length) hata('proje kataloğunda boş strateji: ' + dizin + ' satır ' + (i + 1) + ' -> ' + ad);
  for (const s of stratejiler) if (!PROJE_STRATEJI.includes(s)) hata('proje kataloğunda geçersiz strateji: satır ' + (i + 1) + ' -> ' + s);
}
// Bölüm tablosunun bir satırı: sütun sayısı, kapsam, strateji ve sınıflandırma (kayıt/paket/dışlanan); hayalet kayıt yok.
function projeSatiriniDenetle(dizin, satir, i, kume, gorulen) {
  if (!satir.startsWith('| ') || !satir.endsWith(' |')) return;
  const h = satir.split('|');
  const einstAd = h.length > 1 ? h[1].trim() : '';
  if (h.length !== 8 && einstAd !== 'Repo' && !/^:?-+$/.test(einstAd)) { hata('proje kataloğunda sütun sayısı bozuk (8 olmalı): ' + dizin + ' satır ' + (i + 1)); return; }
  if (h.length !== 8) return;
  const ad = h[1].trim();
  if (ad === 'Repo' || /^:?-+$/.test(ad)) return;
  stratejileriDenetle(dizin, satir, i, ad, h[3].trim().toLowerCase());
  const baglanti = /\((https?:[^)]+)\)/.exec(h[1]);
  if (!baglanti) return;
  const repo = repoKoku(baglanti[1]);
  gorulen.repolar.add(repo);
  gorulen.bolum.set(repo, dizin.slice(0, 2));
  if (!kume.kayitRepolar.has(repo) && !kume.paketRepolar.has(repo) && !kume.dislananRepolar.has(repo)) hata('proje kataloğunda sınıflandırılmamış satır (kayıt/paket/dışlanan yok): ' + dizin + ' -> ' + ad);
}
// Tek kaydın bölümü iki haneli olmalı ve README tablosunda görüldüğü bölümle aynı kalmalı; reposuz kayıtta tablo karşılaştırması yapılmaz.
function kayitBolumunuDenetle(kayit, gorulen) {
  if (!/^\d{2}$/.test(String(kayit.bolum || ''))) { hata('katalog kaydı bölüm kimliği taşımıyor: ' + kayit.ad); return; }
  const repolar = [kayit.repo, ...(kayit.adimlar || []).map((a) => a.repo)].filter(Boolean).map(repoKoku);
  if (repolar.length && !repolar.some((repo) => gorulen.bolum.get(repo) === kayit.bolum)) hata('katalog kaydının bölümü README tablosuyla uyuşmuyor: ' + kayit.ad + ' (katalog ' + kayit.bolum + ')');
}
// Bölüm kimliği: kayıt defterindeki numara README tablosuyla, paket manifestleri kayıt defteriyle birebir örtüşür.
function bolumKimliginiDenetle(katalog, gorulen, paketAdlari) {
  for (const kayit of katalog ? [...katalog.kayitlar, ...(katalog.dislananlar || [])] : []) kayitBolumunuDenetle(kayit, gorulen);
  for (const b of PROJE_BOLUMLERI) if (b.paket && !paketAdlari.has(b.paket)) hata('bölüm paketi manifesti yok: ' + b.no + ' -> ' + b.paket);
  for (const ad of paketAdlari) if (!PROJE_BOLUMLERI.some((b) => b.paket === ad || (b.ekPaketler || []).includes(ad))) hata('paket manifesti bölüm kayıt defterinde tanımsız: ' + ad);
}
function projeKatalogDenetle() {
  // Sınıflandırma bütünlüğü: her proje satırı katalog kaydı, bölüm paketi ya da gerekçeli dışlananlar listesinde olmalı; tersi de geçerli (hayalet kayıt yok).
  const kume = siniflandirmaKumeleri();
  const gorulen = { repolar: new Set(), bolum: new Map() };
  for (const dizin of PROJE_DIZINLERI) {
    const yol = join(KOK, dizin, 'README.md');
    if (!existsSync(yol)) { hata('Proje dizininde README.md eksik: ' + dizin); continue; }
    readFileSync(yol, 'utf8').split(/\r?\n/).forEach((satir, i) => projeSatiriniDenetle(dizin, satir, i, kume, gorulen));
  }
  for (const [repolar, etiket] of [[kume.kayitRepolar, 'Katalog kaydının'], [kume.paketRepolar, 'Paket kaynağının'], [kume.dislananRepolar, 'Dışlananlar kaydının']]) {
    for (const repo of repolar) if (!gorulen.repolar.has(repo)) hata(etiket + ' proje tablosunda satırı yok: ' + repo);
  }
  bolumKimliginiDenetle(kume.katalog, gorulen, kume.paketAdlari);
}
projeKatalogDenetle();

// Kurulum komut merkezi README'dedir: global kurulum ve proje bölümleri teker tek ajan istemi taşır; proje bölüm tablosu bölüm kayıt defteriyle birebir örtüşür.
function kurulumKomutDenetle() {
  const komutlar = readme.replace(/\r/g, '');
  if (!komutlar.includes('proje bazlıdır') || !komutlar.includes('"global kur"')) hata('README.md kurulum komutları proje/global varsayılanını yazmıyor');
  const bolum = (komutlar.match(/### 1\. Kurulum ve güncelleme[\s\S]*?(?=\n### 2\.)/) || [''])[0];
  const istemler = [...bolum.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (istemler.length !== 1) hata('README.md kurulum bölümü tek ajan istemi (text bloğu) taşımıyor');
  const istem = istemler[0] || '';
  for (const parca of ['agents-tr init', 'agents-tr sync', '--tag <damga>', '--platform', '--opsiyoneller', 'ilk kurulum', 'güncelleme', 'status', 'doctor']) {
    if (!istem.includes(parca)) hata('README.md kurulum istemi eksik parça: ' + parca);
  }
  if (/```bash/.test(bolum)) hata('README.md kurulum bölümünde elle çalıştırılacak komut bloğu kalmamalı');
  if (!komutlar.includes('agents-tr runtime --tag')) hata('README.md runtime komut bağlantısını taşımıyor');
  const projeKurulum = oku('araclar/proje-kur/PROJE-KURULUM.md');
  for (const parca of ['bölümdeki her repoyu', 'kaç repo varsa o kadar seçenek']) {
    if (!projeKurulum.includes(parca)) hata('PROJE-KURULUM.md seçim sorusu kuralını taşımıyor: ' + parca);
  }
  if (/önerilen güncelleme yolu|KURULUM\.md protokolüne göre global kur/i.test(komutlar)) hata('README.md eski global kurulum promptu veya önerilen yol kalıntısı taşıyor');
  projeIstemDenetle(komutlar);
}
// Belge kesiti: `bas` başlığından `son` başlığına kadar (son başlık hariç).
function belgeKesiti(komutlar, bas, son) {
  const i = komutlar.indexOf(bas);
  const j = komutlar.indexOf('\n' + son, i);
  return i < 0 ? '' : komutlar.slice(i, j < 0 ? undefined : j);
}
// Proje bölümleri: tek istem şablonu + kayıt defteriyle birebir bölüm tablosu; bölümün özel kuralları veridedir (bolumler.json sonAdimlar), istemde değil.
function projeIstemParcalariniDenetle(istem, b, kayitlar) {
  const parcalar = ['global kurma', '--platform <etkin platform>', 'agents-tr proje liste', 'bölümdeki her repoyu', 'kaç repo varsa o kadar seçenek', 'agents-tr proje plan', '--secim <hepsi|hic|ad,ad>', 'ek paket adı', 'paket kaynağı', 'agents-tr proje durum', '`kur` alt komutuyla', 'durup bildir', 'onay', 'dislananlar', 'sonAdimlar', 'paket', '--bolum ' + b.no + ' ', '/' + b.dizin + '/linkler.md'];
  if (b.paket) parcalar.push(b.paket);
  for (const paket of b.ekPaketler || []) parcalar.push(paket);
  for (const kayit of kayitlar) if (String(kayit.bolum).padStart(2, '0') === b.no) parcalar.push(kayit.ad);
  for (const parca of parcalar) {
    if (!istem.includes(parca)) hata('README.md bölüm ' + b.no + ' istemi eksik parça: ' + parca);
  }
}
function projeKomutlariniDenetle(komutBolumu) {
  for (const parca of ['agents-tr proje kur --bolum', 'agents-tr proje kaldir', 'agents-tr proje temizle', 'agents-tr proje durum']) {
    if (!komutBolumu.includes(parca)) hata('README.md proje komutu eksik: ' + parca);
  }
}
// README bölüm tablosu ve bölüm README kurulum notları kayıt defterinden türetilir: her bölüm bir satır, kendi numarasıyla not.
function bolumTablosunuDenetle(bolum) {
  for (const b of PROJE_BOLUMLERI) {
    const satir = '| `' + b.no + '` | `' + b.dizin + '` | ' + (b.paket ? '`' + b.paket + '`' : '—') + ' |';
    if (!bolum.includes(satir)) hata('README.md bölüm tablosu bölüm kayıt defteriyle uyuşmuyor: ' + b.no);
  }
}
function bolumNotlariniDenetle(komutlar) {
  const capa = [...baslikCapalari(komutlar)].find((c) => c.startsWith('2-proje-b')) || '';
  for (const b of PROJE_BOLUMLERI) {
    const not = '> **Bu bölümü projeye kur:** [README.md](../README.md#' + capa + ') tek proje istemine bölüm numarası `' + b.no + '` ve seçim';
    const metin = existsSync(join(KOK, b.dizin, 'README.md')) ? readFileSync(join(KOK, b.dizin, 'README.md'), 'utf8').replace(/\r/g, '') : '';
    if (!capa || !metin.includes(not)) hata('Bölüm README kurulum notu tek proje istemine yönlendirmiyor: ' + b.dizin);
  }
}
function projeIstemDenetle(komutlar) {
  const bolum = belgeKesiti(komutlar, '### 2. Proje bölümü', '### 3.');
  const istemler = [...bolum.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (istemler.length !== PROJE_BOLUMLERI.length) hata('README.md proje bölümünde her bölüm için bir ajan istemi (text bloğu) bulunmalı: ' + PROJE_BOLUMLERI.length + ' bölüm, ' + istemler.length + ' istem');
  let kayitlar = [];
  try {
    kayitlar = JSON.parse(readFileSync(join(KOK, 'araclar', 'proje-kur', 'katalog.json'), 'utf8').replace(/^\uFEFF/, '')).kayitlar || [];
  } catch (e) {
    hata('katalog.json okunamadı: ' + (e instanceof Error ? e.message : String(e)));
  }
  PROJE_BOLUMLERI.forEach((b, i) => projeIstemParcalariniDenetle(istemler[i] || '', b, kayitlar));
  projeKomutlariniDenetle(belgeKesiti(komutlar, '### 3. Proje komutları', '### 4.'));
  bolumTablosunuDenetle(bolum);
  bolumNotlariniDenetle(komutlar);
}
kurulumKomutDenetle();

// Hazırlık kanıtı tek kaynaktan taşınır: köprü çıktısı, rol tablosu ve kurulum doğrulaması aynı sözleşmeyi taşımalı.
function hazirlikDenetle() {
  const cekirdek = readFileSync(join(KOK, 'araclar', 'yerel', 'yerel-cekirdek.mjs'), 'utf8');
  if (!cekirdek.includes('export function hazirlikOlc')) hata('Hazırlık kanıtı üreticisi eksik');
  const talimat = talimatMetni();
  // Sözleşme kancanın tam çıktısını kollar: dinamik hazırlık satırları + talimat; yineleme denetimi yalnız statik Türkçe bölüme bakar.
  const kanca = kancaCiktisi({ hook_event_name: 'SessionStart', source: 'startup' }).additionalContext;
  if (!kanca.includes('canli-dogrulanmadi') || !kanca.includes('yerel_durum')) hata('Köprü talimatı hazırlık kanıtı sözleşmesini taşımıyor');
  if (/en ucuza|kapanışta kullanmadığın/i.test(kanca)) hata('Köprü talimatı kanıt önceliğiyle çelişen "en ucuza" ifadesi taşıyor');
  const yineleme = talimatYinelemeHatasi(talimat);
  if (yineleme) hata(yineleme);
  const roller = readFileSync(join(KOK, '01-yuklenecekler', 'arac-rolleri.md'), 'utf8');
  if (!roller.includes('## Hazırlık kanıtı')) hata('arac-rolleri.md hazırlık kanıtı bölümü yok');
  const kurulum = readFileSync(join(KOK, 'KURULUM.md'), 'utf8');
  if (!kurulum.includes('Hazırlık kanıtı')) hata('KURULUM.md hazırlık doğrulaması yok');
}
hazirlikDenetle();

// Çalıştırılabilir proje kataloğu: kayıtlar sıralı adım taşır; yüzen sürüm yasak.
function projeKurKatalogDenetle() {
  const yol = join(KOK, 'araclar', 'proje-kur', 'katalog.json');
  if (!existsSync(yol)) { hata('Çalıştırılabilir katalog eksik: araclar/proje-kur/katalog.json'); return; }
  let veri;
  try { veri = JSON.parse(readFileSync(yol, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { hata('katalog.json çözülemedi: ' + (e instanceof Error ? e.message : String(e))); return; }
  if (!veri || veri.surum !== 1 || !Array.isArray(veri.kayitlar) || !veri.kayitlar.length) { hata('katalog.json geçersiz: sürüm 1 ve kayitlar dizisi gerekli'); return; }
  const adlar = new Set();
  for (const kayit of veri.kayitlar) {
    if (!kayit || typeof kayit.ad !== 'string' || !kayit.ad.trim()) hata('katalog.json adsız kayıt');
    else if (adlar.has(kayit.ad)) hata('katalog.json yinelenen ad: ' + kayit.ad);
    else adlar.add(kayit.ad);
    if (!Array.isArray(kayit.adimlar) || !kayit.adimlar.length) hata('katalog.json adımsız kayıt: ' + (kayit && kayit.ad));
    if (JSON.stringify(kayit).includes('@latest')) hata('katalog.json yüzen @latest: ' + (kayit && kayit.ad));
    // Telemetri disiplini (PROJE-KURULUM §7): pip/npm adımı taşıyan kayıt telemetri kapatma yolunu ya da doğrulanmalı işaretini sinir alanında belirtmeli.
    if (kayit && Array.isArray(kayit.adimlar) && kayit.adimlar.some((a) => a.tip === 'pip' || a.tip === 'npm') && !/telemetri/i.test(String(kayit.sinir || ''))) hata('katalog.json telemetri notu eksik: ' + kayit.ad);
  }
  // Tam adım şeması: tip enum, pin disiplini ve alan tipleri proje-kur'un kendi denetçisiyle ölçülür.
  try { katalogOku(yol); } catch (e) { hata('katalog.json şema denetimi: ' + (e instanceof Error ? e.message : String(e))); }
  const paketKoku = join(KOK, 'araclar', 'proje-kur', 'paketler');
  if (existsSync(paketKoku)) {
    const manifestler = [];
    for (const ad of readdirSync(paketKoku).filter((a) => a.endsWith('.json'))) {
      try { manifestler.push(manifestPaketOku(paketKoku, ad.slice(0, -5))); } catch (e) { hata('paket manifesti geçersiz: ' + ad + ' (' + (e instanceof Error ? e.message : String(e)) + ')'); }
    }
    for (const cakisma of paketCakismalari(veri, manifestler)) hata('paket manifesti katalog kaydıyla çakışıyor: ' + cakisma);
  }
}
projeKurKatalogDenetle();

// Global kurulum manifesti çalıştırılabilir kaynaktır: şema, kapsam ve yüzen sürüm yasağı denetlenir.
function kurulumManifestiDenetle() {
  const yol = join(KOK, 'araclar', 'kurulum-manifesti.json');
  if (!existsSync(yol)) { hata('Kurulum manifesti eksik: araclar/kurulum-manifesti.json'); return; }
  let veri;
  try { veri = JSON.parse(readFileSync(yol, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { hata('Kurulum manifesti çözülemedi: ' + (e instanceof Error ? e.message : String(e))); return; }
  for (const h of manifestDogrula(veri)) hata('Kurulum manifesti: ' + h);
  const idler = new Set((veri.bilesenler || []).map((b) => b && b.id));
  for (const zorunlu of ['context7', 'trail', 'context-mode', 'chrome-devtools', 'agent-browser', 'serena', 'ripwire', 'fastsh', 'beceri-ponytail', 'beceri-simplify-codebase', 'beceri-vibesec', 'beceri-superpowers', 'sp-skills', 'officecli', 'docling', 'poline']) {
    if (!idler.has(zorunlu)) hata('Kurulum manifesti bileşeni eksik: ' + zorunlu);
  }
  if (!Array.isArray(veri.tarayici && veri.tarayici.bilesenler) || !veri.tarayici.bilesenler.length) hata('Kurulum manifesti tarayıcı bileşenleri eksik');
  const envanter = oku('01-yuklenecekler/envanter.md');
  const opsiyonel = oku('02-opsiyoneller/envanter.md');
  for (const paket of ['@upstash/context7-mcp', '@trailhq/trail-code', 'context-mode', 'chrome-devtools-mcp', 'agent-browser', 'serena-agent']) {
    if (!envanter.includes(paket)) hata('Kurulum manifesti paketi envanterde yok: ' + paket);
  }
  for (const paket of ['@officecli/officecli', 'docling-mcp', 'poline']) {
    if (!opsiyonel.includes(paket)) hata('Kurulum manifesti opsiyonel paketi envanterde yok: ' + paket);
  }
  if (!/araclar\/kurulum-manifesti\.json/.test(readme)) hata('README.md kurulum manifesti satırını/bağlantısını taşımıyor');
}
kurulumManifestiDenetle();

const tr = oku('AGENTS-tr.md');
const en = oku('AGENTS-en.md');
const anayasaKarakter = [...tr].length;
if (anayasaKarakter > ANAYASA_KARAKTER_SINIRI) hata('AGENTS-tr.md 24.000 kod noktası sınırını aşıyor: ' + anayasaKarakter);
const trDamga = (tr.match(DAMGA_DESENI) || [])[1];
const enDamga = (en.match(DAMGA_DESENI) || [])[1];
if (!trDamga || trDamga !== enDamga) hata('Çeviri damgası kaynakla eşleşmiyor: ' + trDamga + ' -> ' + enDamga);
const numara = (t, desen) => [...t.matchAll(desen)].map((x) => x[1]).join(',');
if (numara(tr, /^(\d+\.\d+)\.\s/gm) !== numara(en, /^(\d+\.\d+)\.\s/gm)) hata('Çeviri kural numaraları eşleşmiyor');
if (numara(tr, /^## (\d+)\./gm) !== numara(en, /^## (\d+)\./gm)) hata('Çeviri bölüm numaraları eşleşmiyor');
if (!tr.includes('Türkçe iletişim')) hata('Türkçe kaynakta Türkçe iletişim kuralı yok');
if (!en.includes('communicate with me in Turkish')) hata('İngilizce çeviride Türkçe iletişim kuralı yok');

for (const [ad, metin] of [['AGENTS-tr.md', tr], ['AGENTS-en.md', en]]) {
  for (const no of ['2.4', '4.1', '4.7', '4.10']) {
    // Blok tarama: kural satırından sonraki kurala kadar tüm gövde denetlenir, ilk satır değil.
    const baslangic = metin.search(new RegExp('^' + no.replace('.', '\\.') + '\\. ', 'm'));
    if (baslangic < 0) continue;
    const kalan = metin.slice(baslangic + 1);
    const sonraki = kalan.search(/^\d+\.\d+\. /m);
    const blokMetni = (sonraki >= 0 ? kalan.slice(0, sonraki) : kalan).toLowerCase();
    for (const arac of ANAYASA_YASAK_ARACLAR) if (blokMetni.includes(arac)) hata('§' + no + ' araç adı taşımamalı: ' + ad + ' -> ' + arac);
  }
}
// TR/EN madde gövdeleri boş olamaz: kısa bir çeviri gövdesi de hata sayılır.
{
  const govdesiz = (t) => [...t.matchAll(/^(\d+\.\d+)\.\s(.*)$/gm)].filter((m) => m[2].trim().length < 20).map((m) => m[1]);
  for (const [ad2, metin2] of [['AGENTS-tr.md', tr], ['AGENTS-en.md', en]]) {
    for (const no of govdesiz(metin2)) hata('Boş veya aşırı kısa kural gövdesi: ' + ad2 + ' §' + no);
  }
}

const disBaglantilar = (metin) => (metin.match(URL_DESENI) || []).filter((url) => url !== DEPO_ADRESI);
const LINKLER_DIZINLERI = new Set(['denenecekler', 'alternatifler', 'dokumantasyon']);
for (const d of readdirSync(KOK)) {
  if (d.startsWith('.') || !statSync(join(KOK, d)).isDirectory()) continue;
  if (!/^\d{2}-/.test(d) && !LINKLER_DIZINLERI.has(d)) continue;
  const r = join(d, 'README.md');
  const l = join(d, 'linkler.md');
  if (!existsSync(join(KOK, r))) continue;
  const a = disBaglantilar(oku(r));
  if (!existsSync(join(KOK, l))) {
    if (a.length) hata('Dizinde linkler.md eksik: ' + d);
    continue;
  }
  if (!a.length) { hata('Dizinde gereksiz linkler.md (README dış bağlantısı yok): ' + d); continue; }
  const b = disBaglantilar(oku(l));
  if (JSON.stringify(a) !== JSON.stringify(b)) hata('Bağlantı listesi README ile eşleşmiyor: ' + d);
}

function baslikCapalari(metin) {
  const capalar = new Set();
  for (const satir of metin.split(/\r?\n/)) {
    const m = satir.match(/^#{1,6}\s+(.+)$/);
    if (!m) continue;
    const slug = m[1].trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
    capalar.add(slug);
  }
  return capalar;
}
const capaOnbellegi = new Map();
function capalarIcin(yol) {
  if (!capaOnbellegi.has(yol)) {
    let set = new Set();
    try { set = baslikCapalari(readFileSync(join(KOK, yol), 'utf8')); } catch { /* yoksa boş küme */ }
    capaOnbellegi.set(yol, set);
  }
  return capaOnbellegi.get(yol);
}
// MCP girdi dizisini nesne olan/olmayan diye ayırır; bozuk girdiler çökme yerine raporlanır.
function gecerliMcpGirdileri(girdiler) {
  const gecerli = [];
  const gecersiz = [];
  for (const [ad, tanim] of girdiler) {
    if (tanim && typeof tanim === 'object' && !Array.isArray(tanim)) gecerli.push([ad, tanim]);
    else gecersiz.push(ad);
  }
  return { gecerli, gecersiz };
}

function mcpGirdileriniGecerliYap(platform, girdiler) {
  const ayrik = gecerliMcpGirdileri(girdiler);
  for (const ad of ayrik.gecersiz) hata(platform + ': MCP girdisi nesne değil: ' + ad);
  return ayrik.gecerli;
}

function icHedefDenetle(d, ham) {
  if (/^(https?:\/\/|mailto:)/.test(ham)) return;
  const parcalar = ham.split('#');
  const hedef = parcalar[0];
  let cap = '';
  try { cap = parcalar.length > 1 ? decodeURIComponent(parcalar.slice(1).join('#')) : ''; } catch { hata('Kırık bölüm çapası: ' + d + ' -> ' + ham); return; }
  let hedefYol = d;
  if (hedef) {
    // Kok dizinden cozum: ../ ile baslayanlar icin dirname zincirini uygula
    if (dirname(d) !== '.') {
      const taban = dirname(d).split(/[\\/]/);
      for (const p of hedef.split(/[\\/]/)) {
        if (p === '..') taban.pop();
        else if (p && p !== '.') taban.push(p);
      }
      hedefYol = taban.join('/');
    } else {
      const parcalar2 = [];
      for (const p of hedef.split(/[\\/]/)) { if (p === '..') parcalar2.pop(); else if (p && p !== '.') parcalar2.push(p); }
      hedefYol = parcalar2.join('/');
    }
    hedefYol = hedefYol.replace(/\/+$/, '') || 'README.md';
    if (!existsSync(join(KOK, hedefYol))) { hata('Kırık iç link: ' + d + ' -> ' + ham); return; }
  }
  if (cap && hedefYol.endsWith('.md') && !capalarIcin(hedefYol).has(cap.toLowerCase())) {
    hata('Kırık bölüm çapası: ' + d + ' -> ' + ham);
  }
}
for (const d of mdDosyalari) {
  const metin = oku(d);
  for (const m of metin.matchAll(/\]\(([^)]+)\)/g)) icHedefDenetle(d, m[1]);
  // Referans tanımları ve ham <a href> bağlantıları da aynı denetimden geçer.
  for (const m of metin.matchAll(/^\[[^\]]+\]:\s*(\S+)/gm)) icHedefDenetle(d, m[1].replace(/^<|>$/g, ''));
  for (const m of metin.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) icHedefDenetle(d, m[1]);
}

const eksikLlmsKaynak = [...PAKET_DOSYALARI, ...EK_HAM_DOSYALAR, ...SITE_EK_DOSYALAR].filter((d) => !existsSync(join(KOK, d.yol)));
for (const d of eksikLlmsKaynak) hata('llms kaynağı eksik: ' + d.yol);
if (eksikLlmsKaynak.length === 0) {
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  const okuLf = (p) => oku(p).replace(/\r\n/g, '\n');
  if (!existsSync(join(KOK, 'llms.txt')) || okuLf('llms.txt') !== llmsTxt) hata('llms.txt eksik veya güncel değil (node araclar/llms-uret.mjs)');
  if (!existsSync(join(KOK, 'llms-full.txt')) || okuLf('llms-full.txt') !== llmsFullTxt) hata('llms-full.txt eksik veya güncel değil (node araclar/llms-uret.mjs)');
}

// Ortam denetimi: filo platformlarının MCP girdileri ve hook'ları repo sınırlarına karşı ölçülür; yalnız okunur.
async function cevreDenetle() {
  const ev = homedir();
  const canliAdaylari = [];
  const semaAdaylari = [];

  // Kanca hangi yönetilen araca ait: taban adı (fastsh/serena-hooks/kapanis/hook.mjs/--talimat) önce, sonra yönetilen ad taraması.
  function kancaSinifi(kanca) {
    if (!kanca || typeof kanca !== 'object') return '';
    const komut = typeof kanca.command === 'string' ? kanca.command : '';
    const parcalar = komutParcalari(komut);
    const args = Array.isArray(kanca.args) ? kanca.args.map(String) : parcalar.slice(1);
    const adlar = parcalar.concat(args).map(komutTabani);
    if (adlar.some((b) => /^fastsh(\.exe)?$/.test(b))) return 'fastsh';
    if (adlar.some((b) => b.startsWith('serena-hooks'))) return 'serena';
    if (adlar.some((b) => b === 'kapanis-denetle.mjs')) return 'kapanis';
    if (adlar.some((b) => b === 'ag-kancasi.mjs')) return 'agcwd';
    if (komut.includes('context-mode') || adlar.some((b) => b === 'hook.mjs')) return 'context-mode';
    if (args.includes('--talimat') || adlar.some((b) => b === 'yerel-araclar.mjs')) return 'kopru';
    const metin = JSON.stringify(kanca).toLowerCase();
    return YONETILEN_KANCA_ADLARI.find((ad) => metin.includes(ad)) || '';
  }

  // Kanca alanları ZCode/Antigravity şemasına karşı denetlenir: şemada olmayan alan kancayı sessizce düşürebilir.
  function kancaAlanDenetle(platform, kanca) {
    if (!kanca || typeof kanca !== 'object' || Array.isArray(kanca)) { hata(platform + ': kanca nesnesi değil'); return; }
    const tur = kanca.type;
    if (tur !== 'process' && tur !== 'command') { hata(platform + ': bilinmeyen kanca türü: ' + String(tur)); return; }
    const izinli = tur === 'process' ? PROCESS_KANCA_ALANLARI : COMMAND_KANCA_ALANLARI;
    const fazladan = Object.keys(kanca).filter((a) => !izinli.includes(a));
    if (fazladan.length) hata(platform + ': ' + tur + ' kanca bilinmeyen alan: ' + fazladan.join(', '));
    if (typeof kanca.command !== 'string' || !kanca.command) hata(platform + ': kanca command boş');
    if (tur === 'process' && kanca.args !== undefined && (!Array.isArray(kanca.args) || kanca.args.some((a) => typeof a !== 'string'))) hata(platform + ': process kanca args dizi olmalı');
  }
  function processAlanDenetle(platform, kanca) { kancaAlanDenetle(platform, kanca); }
  function matcherDenetle(platform, matcher, konum) {
    if (matcher === undefined) return;
    if (typeof matcher !== 'string') { hata(platform + ': ' + konum + ' matcher metin olmalı'); return; }
    try { new RegExp(matcher); } catch { hata(platform + ': ' + konum + ' matcher geçersiz regex: ' + matcher); }
  }
  function hooksUstDenetle(platform, hooks) {
    const fazladan = Object.keys(hooks).filter((a) => !HOOKS_UST_ALANLARI.includes(a));
    if (fazladan.length) hata(platform + ': hooks üst alanları bilinmeyen: ' + fazladan.join(', '));
    const events = hooks.events;
    if (events !== undefined && (events === null || typeof events !== 'object' || Array.isArray(events))) { hata(platform + ': hooks.events nesne olmalı'); return {}; }
    for (const olay of Object.keys(events || {})) {
      if (!ZCODE_HOOK_OLAYLARI.includes(olay)) hata(platform + ': desteklenmeyen kanca olayı: ' + olay);
      const liste = events[olay];
      if (!Array.isArray(liste)) { hata(platform + ': hooks.events.' + olay + ' dizi olmalı'); continue; }
      for (const girdi of liste) {
        if (!girdi || typeof girdi !== 'object' || Array.isArray(girdi)) { hata(platform + ': kanca girdisi nesne değil: ' + olay); continue; }
        const izinli = ['matcher', 'hooks'];
        const ekstra = Object.keys(girdi).filter((a) => !izinli.includes(a));
        if (ekstra.length) hata(platform + ': kanca girdisi bilinmeyen alan: ' + ekstra.join(', '));
        matcherDenetle(platform, girdi.matcher, 'hooks.events.' + olay);
        if (!Array.isArray(girdi.hooks) || !girdi.hooks.length) hata(platform + ': hooks.events.' + olay + ' hooks listesi boş');
      }
    }
    return events || {};
  }

  // Tanımlı bir girdinin komutunu ve tüm argümanlarını tek düzeye indirir (OpenCode'da komut dizi olabilir).
  function komutVeArgumanlar(tanim) {
    const komutDizisi = Array.isArray(tanim && tanim.command) ? tanim.command.map(String) : [];
    return {
      komut: String(komutDizisi[0] || (tanim && tanim.command) || '').split(/[\\/]/).pop(),
      args: [...komutDizisi.slice(1), ...(Array.isArray(tanim && tanim.args) ? tanim.args.map(String) : [])]
    };
  }

  // Canlı deneme için tam komutu, argümanları ve girdiye özgü ortamı verir.
  function calistirmaBilgisi(tanim) {
    const dizi = Array.isArray(tanim && tanim.command) ? tanim.command.map(String) : [];
    return {
      komut: dizi.length ? dizi[0] : String((tanim && tanim.command) || ''),
      args: [...dizi.slice(1), ...(Array.isArray(tanim && tanim.args) ? tanim.args.map(String) : [])],
      env: (tanim && (tanim.env || tanim.environment)) || {}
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
      const sayisal = /^\s*(#?)\s*(toolCallTimeoutMs|startupTimeoutMs):\s*(\d+)\s*$/.exec(satir);
      if (sayisal) {
        if ((sayisal[1] === '#') === girdi.kapali) girdi.tanim[sayisal[2]] = Number(sayisal[3]);
        continue;
      }
      const yukleme = /^\s*(#?)\s*toolLoading:\s*(on-demand|eager)\s*$/.exec(satir);
      if (yukleme) {
        if ((yukleme[1] === '#') === girdi.kapali) girdi.tanim.toolLoading = yukleme[2];
        continue;
      }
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

  // Her platformun MCP zaman aşımı alanı ve milisaniyeye çevrim katsayısı; köprü ve Serena en az 240 sn olmalı. Alanı olmayan platformlar (VS Code editör yüzeyi, CodeBuddy CLI) listede yoktur: platform varsayılanı geçerlidir (platformlar.md normalizasyon tablosu).
  const ZAMAN_ASIMI_ALANLARI = { ZCode: ['timeoutMs', 1], Antigravity: ['timeoutSeconds', 1000], OpenCode: ['timeout', 1], 'DeepSeek Harness': ['toolCallTimeoutMs', 1], Qoder: ['timeout', 1], Cline: ['timeout', 1000], 'ChatGPT/Codex': ['tool_timeout_sec', 1000], 'Gemini CLI': ['timeout', 1] };
  // Platformun araç şemasını ne zaman gönderdiğini tek sözcükle verir; tanınmayan platform boş kalır.
  function yuklemeModu(platform, tanim) {
    if (platform === 'ZCode') return 'ertelenmis';
    if (platform === 'Antigravity') {
      const tools = tanim && tanim.tools && typeof tanim.tools === 'object' ? tanim.tools : {};
      return Object.values(tools).some((t) => t && t.eager === true) ? 'kismi-eager' : 'lazy';
    }
    if (platform === 'OpenCode') return tanim && tanim.codemode === false ? 'dogrudan' : 'code-mode';
    if (platform === 'DeepSeek Harness') return tanim && tanim.toolLoading === 'on-demand' ? 'on-demand' : 'eager';
    return '';
  }
  const tarayiciKatmaniKurulu = existsSync(join(ev, '.agents', 'tarayici.json'));

  function girdileriYaz(platform, girdiler) {
    let yerelAraclarVar = false;
    const kayit = { platform, etkin: [], kapali: [], sunucular: [] };
    if (!girdiler.length) {
      yaz(platform + ': MCP girdisi yok');
    } else {
      const kapali = girdiler.filter(([, tanim]) => tanim.disabled === true || tanim.enabled === false).map(([ad]) => ad);
      const etik = girdiler.filter(([ad]) => !kapali.includes(ad)).map(([ad]) => ad);
      kayit.etkin = etik;
      kayit.kapali = kapali;
      yaz(platform + ': ' + etik.length + ' etkin' + (etik.length ? ' (' + etik.join(', ') + ')' : '') + ', ' + kapali.length + ' kapalı' + (kapali.length ? ' (' + kapali.join(', ') + ')' : ''));
      for (const [ad, tanim] of girdiler) {
        const { komut, args, env } = calistirmaBilgisi(tanim);
        const yukleme = yuklemeModu(platform, tanim);
        kayit.sunucular.push({ ad, acik: !kapali.includes(ad), komut, argSayisi: args.length, yukleme });
        if (!kapali.includes(ad) && komut && !tanim.url) {
          semaAdaylari.push({ platform, ad, komut, args, env, anahtar: ad + '|' + komut + '|' + args.join('\u0000') });
        }
        // Araç pasife alınmaz; ağır sunucunun şeması platformun yerel ertelemesiyle bağlam dışında tutulur.
        if (!kapali.includes(ad) && AGIR_MCP_SUNUCULARI.includes(ad)) {
          if (yukleme === 'kismi-eager') uyar('Antigravity: ' + ad + ' içinde eager araç var; şema her turda gider (lazy varsayılanı koru)');
          if (yukleme === 'dogrudan') uyar('OpenCode: ' + ad + ' codemode: false; tam şema her turda gider (Code Mode varsayılanı koru)');
          if (yukleme === 'eager' && platform === 'DeepSeek Harness') uyar('DeepSeek Harness: ' + ad + ' toolLoading on-demand değil; tam şema her istekte gider (yükseltme sonrası on-demand)');
        }
        // Envanter dışı etkin/kapalı MCP kayıtları silinmez: aday listesine yazılır; eklenti kaynaklı olan korunur.
        if (!ENVANTER_MCP.includes(ad)) {
          const bilgi = { platform, ad, etkin: !kapali.includes(ad), neden: KAPSAM_DISI_MCP.includes(ad) ? 'bilinen kapsam dışı' : 'envanter dışı' };
          if (!KAPSAM_DISI_MCP.includes(ad) && EKLENTI_YOLU.test(JSON.stringify(tanim))) rapor.temizlik.korunanlar.push({ ...bilgi, neden: 'eklenti/platform kaynaklı' });
          else rapor.temizlik.adaylar.push(bilgi);
        }
        // OpenCode 2.x yerel sunucuda protokol modu açık yazılmalı; auto yoklaması klasik el sıkışmayı düşürebilir.
        if (platform === 'OpenCode' && tanim.type === 'local' && !kapali.includes(ad) && !['legacy', '2026-07-28'].includes(tanim.protocol)) {
          hata('OpenCode: ' + ad + ' için protocol açık olmalı (legacy ya da 2026-07-28); auto yoklaması el sıkışmayı düşürebilir');
        }
        if (ad === 'yerel-araclar' && !kapali.includes(ad)) {
          yerelAraclarVar = true;
          const yol = args[0] || '';
          if (!yol || !isAbsolute(yol) || basename(yol).toLowerCase() !== 'yerel-araclar.mjs') hata(platform + ': yerel-araclar girdisi kalıcı kopyayı göstermeli ({args: [<mutlak yol>/yerel-araclar.mjs]}): ' + (yol || '(yok)'));
          else yaz('Yerel araç köprüsü: ' + yol);
        }
        if (ad === 'serena' && !kapali.includes(ad)) {
          const i = args.indexOf('--agent-interface');
          const arayuz = i >= 0 ? args[i + 1] : (args.find((a) => a.startsWith('--agent-interface=')) || '').split('=')[1];
          if (arayuz !== 'tools') hata(platform + ': serena --agent-interface tools olmalı (REPL 2 araç; tools 21 kendini açıklayan araç)');
        }
        if ((ad === 'yerel-araclar' || ad === 'serena') && !kapali.includes(ad) && ZAMAN_ASIMI_ALANLARI[platform]) {
          const [alan, carpan] = ZAMAN_ASIMI_ALANLARI[platform];
          const ham = tanim[alan];
          const nesneTimeout = platform === 'OpenCode' && ham && typeof ham === 'object' && !Array.isArray(ham);
          const zamanAsimi = nesneTimeout ? Math.min(Number(ham.startup), Number(ham.catalog)) * carpan : Number(ham) * carpan;
          const gecerli = nesneTimeout
            ? Number.isFinite(Number(ham.startup)) && Number.isFinite(Number(ham.catalog)) && Number(ham.startup) * carpan >= 240000 && Number(ham.catalog) * carpan >= 240000
            : Number.isFinite(zamanAsimi) && zamanAsimi >= 240000;
          if (!gecerli) hata(platform + ': ' + ad + ' ' + alan + ' en az ' + (240000 / carpan) + ' olmalı' + (nesneTimeout ? ' (startup ve catalog)' : '') + ' (varsayılan 30 sn ripwire/trail build için yetersiz)');
        }
        // VS Code'da yalnız Copilot native yüzeyi timeout alanı taşır; alan varsa en az 240 sn olmalı, editör yüzeyinde alan yoktur.
        if ((ad === 'yerel-araclar' || ad === 'serena') && !kapali.includes(ad) && platform === 'VS Code (Copilot)' && tanim.timeout !== undefined) {
          if (!Number.isFinite(Number(tanim.timeout)) || Number(tanim.timeout) < 240000) hata(platform + ': ' + ad + ' timeout en az 240000 olmalı (ms, Copilot native yüzeyi)');
        }
        const ajanIndeks = args.indexOf('--agent');
        // --agent=degeri bicimi de denetlenir (ilk eslesme tuzagi)
        for (const a of args) {
          if (a.startsWith('--agent=')) {
            const av = a.slice('--agent='.length);
            if (!av) hata(platform + ': ' + ad + ' için --agent değeri eksik');
            else if (SUNUCU_AJAN_KURALLARI[ad] && SUNUCU_AJAN_KURALLARI[ad].yasak.includes(av)) hata(platform + ': ' + ad + ' için --agent ' + av + ' desteklenmiyor (' + SUNUCU_AJAN_KURALLARI[ad].kaynak + ')');
          }
        }
        if (ajanIndeks >= 0) {
          const ajan = args[ajanIndeks + 1];
          const ikinci = args.indexOf('--agent', ajanIndeks + 2);
          if (ikinci >= 0) hata(platform + ': ' + ad + ' için birden çok --agent: ilki esas alınır');
          if (!ajan || ajan.startsWith('-')) hata(platform + ': ' + ad + ' için --agent değeri eksik');
          else if (SUNUCU_AJAN_KURALLARI[ad] && SUNUCU_AJAN_KURALLARI[ad].yasak.includes(ajan)) hata(platform + ': ' + ad + ' için --agent ' + ajan + ' desteklenmiyor (' + SUNUCU_AJAN_KURALLARI[ad].kaynak + ')');
        }
        if (!kapali.includes(ad) && CANLI_SUNUCULAR.includes(ad)) canliAdaylari.push({ platform, ad, komut, args, env });
        const bulgular = surumsuzBulgular(tanim);
        if (!bulgular.length) continue;
        if (/plugins[\\/]/.test(JSON.stringify(tanim))) uyar(platform + ': eklenti kaynaklı sunucu, sürüm eklentiye ait: ' + ad + ' (' + bulgular.join(', ') + ')');
        else for (const b of bulgular) hata(platform + ': sürümsüz paket: ' + ad + ' -> ' + b);
      }
      const tekrar = girdiler.map(([ad]) => ad).filter((ad, i, t) => t.indexOf(ad) !== i);
      if (tekrar.length) hata(platform + ': aynı MCP sunucusu iki kez tanımlı: ' + [...new Set(tekrar)].join(', '));
    }
    rapor.platformlar.push(kayit);
    if (!yerelAraclarVar) hata(platform + ': yerel-araclar girdisi yok; KURULUM Aşama 3 ile yerel araç köprüsü kurulmalı');
  }

  function jsonOku(yol) {
    if (!existsSync(yol)) return null;
    let ham = readFileSync(yol, 'utf8').replace(/^\uFEFF/, '');
    if (/\.jsonc$/.test(yol)) ham = ham.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, dizi) => dizi || '').replace(/,\s*([}\]])/g, '$1');
    if (!ham.trim()) return { veri: null };
    try {
      return { veri: JSON.parse(ham) };
    } catch (e) {
      return { hata: e.message };
    }
  }

  // --platform verildiğinde seçilmeyen platformlar kapsam dışı bilgiye dönüşür; varsayılan eski davranıştır.
  const kapsamDisiMi = (platform) => SECILI_PLATFORMLAR.length > 0 && !(PLATFORM_ANAHTARI[platform] && SECILI_PLATFORMLAR.includes(PLATFORM_ANAHTARI[platform]));

  // Antigravity kapanış kancası: hooks.json izin tablosuyla denetlenir; hooks.json yoksa settings.json'da arama yapılır.
  const antigravityVar = ['.gemini/antigravity', '.gemini/antigravity-cli', '.gemini/antigravity-ide'].some((d) => existsSync(join(ev, d)));
  if (antigravityVar && !kapsamDisiMi('Antigravity')) {
    const kapanisKancasi = (nesne) => {
      if (!nesne || typeof nesne !== 'object') return false;
      if (Array.isArray(nesne.Stop) && nesne.Stop.some((e) => JSON.stringify(e).includes('kapanis-denetle.mjs'))) return true;
      return Object.values(nesne).some(kapanisKancasi);
    };
    const hooksYolu = join(ev, '.gemini', 'config', 'hooks.json');
    if (existsSync(hooksYolu)) {
      const okunan = jsonOku(hooksYolu);
      if (okunan.hata) hata('Antigravity: hooks.json çözülemedi (' + hooksYolu + '): ' + okunan.hata);
      else antigravityKancalariDenetle(okunan.veri, hooksYolu);
    } else {
      const kancaVar = [join(ev, '.gemini', 'settings.json')].some((dosya) => {
        const okunan = jsonOku(dosya);
        return okunan && !okunan.hata && kapanisKancasi(okunan.veri);
      });
      if (!kancaVar) hata('Antigravity kapanış kancası yok: ~/.gemini/config/hooks.json içine kapanis-denetle.mjs Stop girdisi eklenmeli');
    }
    if (!existsSync(join(ev, '.agents', 'agents-tr', 'kapanis-denetle.mjs'))) hata('Kapanış denetçisi kopyası yok: ~/.agents/agents-tr/kapanis-denetle.mjs');
  }

  // ZCode araç şemalarını erteler ve MCP instructions'ı modele iletmez (2026-12-02 oturum ölçümü): köprünün talimatı SessionStart kancasıyla taşınır; kancanın betiği MCP girdisiyle aynı kalıcı kopyadır.
  function zcodeTalimatKancasiDenetle(v) {
    const hooks = v.hooks && typeof v.hooks === 'object' ? v.hooks : {};
    const betikBul = (args) => Array.isArray(args) && args.find((a) => typeof a === 'string' && isAbsolute(a) && basename(a).toLowerCase() === 'yerel-araclar.mjs');
    const kancaBul = (oge) => (oge && Array.isArray(oge.hooks) ? oge.hooks : []).find((k) => k && k.type === 'process' && k.args && k.args.includes('--talimat') && betikBul(k.args));
    const girdiler = hooks.events && Array.isArray(hooks.events.SessionStart) ? hooks.events.SessionStart : [];
    const kancaGirdisi = girdiler.find((oge) => kancaBul(oge));
    const kanca = kancaGirdisi ? kancaBul(kancaGirdisi) : null;
    if (Object.keys(hooks).length && hooks.enabled !== true) hata('ZCode: hooks.enabled true olmalı; olmadan yapılandırma dosyası kancaları çalışmaz');
    if (!kanca) {
      hata('ZCode: yerel araç köprüsü talimat kancası yok; KURULUM Aşama 3 ile hooks.events.SessionStart altına --talimat kancası kurulmalı');
      return;
    }
    if (kancaGirdisi.matcher !== TALIMAT_ESLESME) hata('ZCode: talimat kancası eşleşmesi ' + TALIMAT_ESLESME + ' olmalı: ' + (kancaGirdisi.matcher || '(yok)'));
    const betik = betikBul(kanca.args);
    yaz('Yerel araç köprüsü talimat kancası: ' + betik + ' --talimat');
    if (typeof kanca.command !== 'string' || !isAbsolute(kanca.command)) hata('ZCode: talimat kancası command mutlak yol olmalı: ' + (kanca.command || '(yok)'));
    const kopru = ham(v).find(([ad]) => ad === 'yerel-araclar');
    const kopruBetigi = kopru ? komutVeArgumanlar(kopru[1]).args[0] : '';
    if (kopruBetigi && resolve(betik).toLowerCase() !== resolve(kopruBetigi).toLowerCase()) hata('ZCode: talimat kancası MCP girdisiyle aynı kalıcı kopyayı göstermeli: ' + betik);
  }

  // ZCode kancaları: izin tablosuna göre (olay, araç, eşleşme, args) denetlenir; yönetilen ad geçmeyen kanca bilgi satırıdır.
  function zcodeKancalariDenetle(v, yol) {
    const hooks = v && v.hooks && typeof v.hooks === 'object' ? v.hooks : {};
    if (Object.keys(hooks).length && hooks.enabled !== true) hata('ZCode: hooks.enabled true olmalı; olmadan yapılandırma dosyası kancaları çalışmaz');
    hooksUstDenetle('ZCode', hooks);
    const olaylar = hooks.events && typeof hooks.events === 'object' ? hooks.events : {};
    const tablo = KANCA_IZIN_TABLOLARI.ZCode;
    let contextModeVar = false;
    let fastshSirasi = -1;
    let contextModeSirasi = -1;
    let sira = 0;
    for (const [olay, girdiler] of Object.entries(olaylar)) {
      for (const girdi of Array.isArray(girdiler) ? girdiler : []) {
        const eslesme = girdi && typeof girdi.matcher === 'string' ? girdi.matcher : '';
        if (girdi && !Array.isArray(girdi.hooks)) continue;
        for (const kanca of girdi && Array.isArray(girdi.hooks) ? girdi.hooks : []) {
          kancaAlanDenetle('ZCode', kanca);
          const sinif = kancaSinifi(kanca);
          if (olay === 'PreToolUse') {
            if (sinif === 'fastsh' && fastshSirasi < 0) fastshSirasi = sira;
            if (sinif === 'context-mode' && contextModeSirasi < 0) contextModeSirasi = sira;
            sira++;
          }
          if (!sinif) { yaz('ZCode: kullanıcı kancası (' + yol + '): ' + olay + (eslesme ? ' / ' + eslesme : '')); continue; }
          const kural = tablo[sinif];
          if (!kural) { hata('ZCode: tablo dışı yönetilen kanca (' + yol + '): ' + sinif + ' / ' + olay); continue; }
          if (!kural.olaylar.includes(olay)) { hata('ZCode: ' + sinif + ' kancası tabloda ' + olay + ' olayında yok (' + yol + ')'); continue; }
          processAlanDenetle('ZCode', kanca);
          if (sinif === 'kopru') {
            const kopruArg = Array.isArray(kanca && kanca.args) ? String(kanca.args[1] || '') : '';
            const beklenenDegerler = olay === 'SessionStart' ? ['startup', 'resume', 'fork', 'clear', 'compact'] : olay === 'PreToolUse' ? ['Edit', 'Write', 'mcp__serena__get_symbols_overview', 'mcp__yerel-araclar__ripwire'] : null;
            const beklenenArg = olay === 'SessionStart' ? '--talimat' : olay === 'PreToolUse' ? '--duzen-kapisi' : '';
            let eslesiyor = false;
            try {
              const desen = new RegExp(eslesme);
              eslesiyor = Boolean(beklenenDegerler) && beklenenDegerler.every((deger) => desen.test(deger));
            } catch {
              eslesiyor = false;
            }
            if (!beklenenDegerler || kopruArg !== beklenenArg || !eslesiyor) {
              hata('ZCode: köprü kancası doğrulanamadı (' + yol + '): ' + olay + ' / ' + (eslesme || '(eşleşme yok)') + ' / ' + (kopruArg || '(argüman yok)') + (beklenenDegerler ? ' — eşleşme şunları kapsamalı: ' + beklenenDegerler.join(', ') : ''));
            }
            continue;
          }
          const komut = kanca && typeof kanca.command === 'string' ? kanca.command : '';
          const args = Array.isArray(kanca && kanca.args) ? kanca.args.map(String) : [];
          if (sinif === 'context-mode') {
            contextModeVar = true;
            const parcalar = komutParcalari(komut);
            const gecerli = kanca.type === 'command' && parcalar.length === 4 && parcalar[2] === '--agent' && parcalar[3] === 'zcode' && parcalar[0] && parcalar[1] && isAbsolute(parcalar[0]) && isAbsolute(parcalar[1]) && komutTabani(parcalar[1]) === 'hook.mjs' && /(?:^|[\\/])context-mode[\\/]hook\.mjs$/i.test(parcalar[1]);
            if (!gecerli) hata('ZCode: context-mode kancası doğrulanamadı (' + yol + '): ' + (komut || '(komut yok)'));
            if (eslesme && eslesme !== CM_ESLESME) uyar('ZCode: context-mode kancası eşleşmesi kanonik değil (' + yol + '): ' + eslesme);
          } else if (sinif === 'fastsh') {
            const gecerli = kanca.type === 'process' && isAbsolute(komut) && /^fastsh(\.exe)?$/i.test(komutTabani(komut)) && JSON.stringify(args) === JSON.stringify(kural.args) && eslesme === kural.eslesme[olay];
            if (!gecerli) hata('ZCode: fastsh kancası doğrulanamadı (' + yol + '): ' + olay + ' / ' + (eslesme || '(eşleşme yok)') + ' / ' + (komut || '(komut yok)') + ' ' + args.join(' '));
          } else if (sinif === 'kapanis') {
            const betik = args.find((a) => isAbsolute(a) && komutTabani(a) === 'kapanis-denetle.mjs');
            const gecerli = kanca.type === 'process' && isAbsolute(komut) && Boolean(betik) && !eslesme;
            if (!gecerli) hata('ZCode: kapanış kancası doğrulanamadı (' + yol + '): ' + olay + ' / ' + (komut || '(komut yok)') + ' ' + args.join(' '));
          } else {
            const eylem = kural.eylemler[olay];
            const gecerli = kanca.type === 'process' && isAbsolute(komut) && komutTabani(komut).startsWith('serena-hooks') && JSON.stringify(args) === JSON.stringify([eylem, '--client', 'zcode']) && (!kural.eslesme[olay] || eslesme === kural.eslesme[olay]);
            if (!gecerli) hata('ZCode: serena kancası doğrulanamadı (' + yol + '): ' + olay + ' / ' + (eslesme || '(eşleşme yok)') + ' / ' + (komut || '(komut yok)') + ' ' + args.join(' '));
          }
        }
      }
    }
    if (fastshSirasi >= 0 && contextModeSirasi >= 0 && fastshSirasi > contextModeSirasi) uyar("ZCode: PreToolUse sırası: fastsh girdisi context-mode'dan önce yazılmalı (ilk deny mesajı fastsh'ınki olmalı)");
    const contextModeEtkin = ham(v).some(([ad, tanim]) => ad === 'context-mode' && !(tanim && (tanim.enabled === false || tanim.disabled === true)));
    if (contextModeEtkin && hooks.enabled === true && !contextModeVar) hata('ZCode: context-mode kancası yok; context-mode setup --agents zcode ile kurulmalı');
  }

  // Antigravity hooks.json: izin tablosu fastsh-enforce, agents-tr-cwd ve agents-tr-kapanis taşır; tablo dışı yönetilen kanca hata.
  function antigravityKancalariDenetle(veri, yol) {
    if (!veri || typeof veri !== 'object' || Array.isArray(veri)) { hata('Antigravity: hooks.json beklenmeyen biçim: ' + yol); return; }
    const tablo = KANCA_IZIN_TABLOLARI.Antigravity;
    const bulunan = new Set();
    for (const [ad, olaylar] of Object.entries(veri)) {
      const olayNesnesi = olaylar && typeof olaylar === 'object' && !Array.isArray(olaylar) ? olaylar : {};
      for (const [olay, girdiler] of Object.entries(olayNesnesi)) {
        for (const girdi of Array.isArray(girdiler) ? girdiler : []) {
          const eslesme = girdi && typeof girdi.matcher === 'string' ? girdi.matcher : '';
          if (girdi && girdi.matcher !== undefined && typeof girdi.matcher !== 'string') { hata('Antigravity: matcher metin olmalı (' + yol + ')'); continue; }
          // Antigravity biçimi karışıktır: PreToolUse girdisi {matcher, hooks:[…]} sarar, Stop girdisi kanca olabilir.
          const kancalar = girdi && Array.isArray(girdi.hooks) ? girdi.hooks : [girdi];
          for (const kanca of kancalar) {
            kancaAlanDenetle('Antigravity', kanca);
            const sinif = kancaSinifi(kanca);
            if (!sinif) { yaz('Antigravity: kullanıcı kancası (' + yol + '): ' + ad); continue; }
            const kural = tablo[sinif];
            if (!kural) { hata('Antigravity: tablo dışı yönetilen kanca (' + yol + '): ' + sinif + ' / ' + olay); continue; }
            if (!kural.olaylar.includes(olay)) { hata('Antigravity: ' + sinif + ' kancası tabloda ' + olay + ' olayında yok (' + yol + ')'); continue; }
            const komut = kanca && typeof kanca.command === 'string' ? kanca.command : '';
            if (antigravityKancaGecerliMi(sinif, kanca, komutParcalari(komut), eslesme, kural, olay)) bulunan.add(sinif);
            else hata('Antigravity: ' + ANTIGRAVITY_KANCA_ETIKETI[sinif] + ' kancası doğrulanamadı (' + yol + '): ' + olay + ' / ' + (eslesme || '(eşleşme yok)') + ' / ' + (komut || '(komut yok)'));
          }
        }
      }
    }
    if (!bulunan.has('kapanis')) hata('Antigravity kapanış kancası yok: ~/.gemini/config/hooks.json içine kapanis-denetle.mjs Stop girdisi eklenmeli');
    if (!bulunan.has('agcwd')) hata('Antigravity cwd kancası yok: ~/.gemini/config/hooks.json içine agents-tr-cwd (PreToolUse, ' + AG_CWD_ESLESME + ') girdisi eklenmeli (agents-tr sync)');
    if (!bulunan.has('kopru')) hata('Antigravity talimat kancası yok: ~/.gemini/config/hooks.json içine agents-tr-talimat (SessionStart, yerel-araclar.mjs --talimat) girdisi eklenmeli (agents-tr sync)');
  }

  function antigravityKuralMetni(platform, yol, hatalar) {
    const anaN = readFileSync(yol, 'utf8').replace(/\r\n/g, '\n');
    const ekGoreli = PLATFORM_YOLLARI[platform] && PLATFORM_YOLLARI[platform].ekKural;
    if (!ekGoreli) return anaN;
    const ekYol = join(ev, ...ekGoreli);
    const ekVar = existsSync(ekYol);
    const ekN = ekVar ? readFileSync(ekYol, 'utf8').replace(/\r\n/g, '\n') : '';
    if (Buffer.byteLength(anaN, 'utf8') > ANTIGRAVITY_KURAL_SINIRI_BAYT) {
      hatalar.push('Antigravity kural dosyası 24000 bayt sınırını aşıyor (kesilir): ' + yol + ' — ajan-yaz uygula ile bölünmeli');
    }
    if (ekVar && Buffer.byteLength(ekN, 'utf8') > ANTIGRAVITY_KURAL_SINIRI_BAYT) {
      hatalar.push('Antigravity ek kural dosyası 24000 bayt sınırını aşıyor (kesilir): ' + ekYol);
    }
    return antigravityKuralBirlestir(anaN, ekN);
  }

  // Kural dosyası denetimi: önek eşitliği + izinli bloklar + agents-tr:tools bayt eşitliği; ek kuralı olan platformda dosya başına 24 KB sınırı denetlenir.
  function kuralDosyasiDenetle(platform, yol) {
    const sonuc = { hatalar: [], uyarilar: [], bloklar: [], yok: false };
    if (!existsSync(yol)) { sonuc.yok = true; return sonuc; }
    const anayasaN = oku('AGENTS-en.md').replace(/\r\n/g, '\n');
    const metinN = antigravityKuralMetni(platform, yol, sonuc.hatalar);
    if (!metinN.startsWith(anayasaN)) { sonuc.hatalar.push('kural dosyası öneki AGENTS-en.md ile eşit değil: ' + yol); return sonuc; }
    let ayrik;
    try { ayrik = kuralDosyasiAyrist(metinN.slice(anayasaN.length)); }
    catch (e) { sonuc.hatalar.push('kural dosyası ayrıştırılamadı (' + yol + '): ' + (e instanceof Error ? e.message : String(e))); return sonuc; }
    sonuc.bloklar = [...ayrik.sira];
    const izinli = KURAL_IZINLI_BLOKLAR[platform] || [];
    for (const ad of ayrik.sira) if (!izinli.includes(ad)) sonuc.uyarilar.push({ zcode: 'ZCode', antigravity: 'Antigravity', opencode: 'OpenCode' }[platform] + ' kural dosyası: beklenmeyen blok: ' + ad);
    if (ayrik.onek || ayrik.artan.length) sonuc.uyarilar.push('kural dosyasında yönetilen bloklar dışında serbest kullanıcı metni var (korunur): ' + yol);
    if (!ayrik.sira.includes('agents-tr:tools')) { sonuc.hatalar.push('kural dosyasında agents-tr:tools bloğu yok: ' + yol); return sonuc; }
    try {
      const beklenen = kuralBlokMetni(join(KOK, '01-yuklenecekler', 'arac-talimati.md'));
      if (ayrik.bloklar['agents-tr:tools'] !== beklenen) sonuc.hatalar.push('kural dosyası agents-tr:tools bloğu kaynağıyla aynı değil (eski blok): ' + yol);
    } catch (e) { sonuc.hatalar.push('agents-tr:tools bloğu kaynağı okunamadı: ' + (e instanceof Error ? e.message : String(e))); }
    return sonuc;
  }

  // Beceri köklerini sayar; yinelenen adları raporlar (arac-rolleri.md yüzey bütçesi).
  function beceriRaporu() {
    for (const [goreli, kapsam] of BECERI_KOKLERI) {
      const dizin = join(ev, goreli);
      const kayit = { kok: goreli, kapsam, sayi: 0, benzersiz: 0, yinelenen: [], kirik: [] };
      if (existsSync(dizin)) {
        const adlar = [];
        const kirik = [];
        const gorulen = new Set();
        const gez = (d) => {
          let gercek;
          try { gercek = realpathSync(d); } catch { return; }
          if (gorulen.has(gercek)) return;
          gorulen.add(gercek);
          let ogeler;
          try { ogeler = readdirSync(d); } catch (e) { uyar('Beceri: ' + goreli + ' okunamadı: ' + (e instanceof Error ? e.message : String(e))); return; }
          for (const ad of ogeler) {
            const p = join(d, ad);
            let st;
            try { st = statSync(p); } catch {
              let lst = null;
              try { lst = lstatSync(p); } catch { /* kaybolan girdi */ }
              if (lst && lst.isSymbolicLink()) kirik.push(ad);
              continue;
            }
            if (st.isDirectory()) gez(p);
            else if (ad === 'SKILL.md') adlar.push(basename(d));
          }
        };
        gez(dizin);
        const sayim = new Map();
        for (const ad of adlar) sayim.set(ad, (sayim.get(ad) || 0) + 1);
        kayit.sayi = adlar.length;
        kayit.benzersiz = sayim.size;
        kayit.yinelenen = [...sayim].filter(([, n]) => n > 1).map(([ad, n]) => ad + '(' + n + ')');
        kayit.kirik = [...new Set(kirik)].sort();
        for (const ad of kayit.kirik) rapor.temizlik.adaylar.push({ platform: kapsam, ad, tur: 'beceri', durum: 'kirik-baglanti', etkin: false, neden: goreli + ' hedefi yok' });
      }
      rapor.beceri.push(kayit);
      yaz('Beceri: ' + kapsam + ' ' + goreli + ' -> ' + kayit.sayi + (kayit.yinelenen.length ? ' (yinelenen: ' + kayit.yinelenen.join(', ') + ')' : '') + (kayit.kirik.length ? ' (kırık bağlantı: ' + kayit.kirik.length + ')' : ''));
    }
  }

  // Kanonik kök tek kaynak: kanonik kökü okumayan platformda bağlantı beklenir, okuyan platformda kopya da bağlantı da gereksizdir.
  function beceriCogaltmaDenetle() {
    const kanonikDizin = join(ev, '.agents', 'skills');
    if (!existsSync(kanonikDizin)) return;
    const kanonik = new Set(readdirSync(kanonikDizin).filter((ad) => existsSync(join(kanonikDizin, ad, 'SKILL.md'))));
    const kanonikKok = kanonikDizin.replace(/\\/g, '/').toLowerCase() + '/';
    const kanonikMi = (p) => {
      try { return realpathSync(p).replace(/\\/g, '/').toLowerCase().startsWith(kanonikKok); } catch { return false; }
    };
    const kurallar = [
      { goreli: '.gemini/config/skills', ad: 'Antigravity', baglantiBeklenir: false },
      { goreli: '.qoder/skills', ad: 'Qoder', baglantiBeklenir: false },
      { goreli: '.workbuddy/skills', ad: 'WorkBuddy', baglantiBeklenir: true },
      { goreli: '.copilot/skills', ad: 'VS Code', baglantiBeklenir: false },
      { goreli: '.cline/skills', ad: 'Cline', baglantiBeklenir: false },
      { goreli: '.codex/skills', ad: 'Codex', baglantiBeklenir: false }
    ];
    for (const kural of kurallar) {
      const dizin = join(ev, kural.goreli);
      if (!existsSync(dizin)) continue;
      const kopya = [];
      let baglanti = 0;
      for (const ad of readdirSync(dizin)) {
        if (!kanonik.has(ad)) continue;
        const yol = join(dizin, ad);
        let st;
        try { st = lstatSync(yol); } catch { continue; }
        // Junction de bağlantıdır: gerçek yol giriş yolundan farklıysa içerik kopyalanmamıştır.
        let gercek = yol;
        try { gercek = realpathSync(yol); } catch { /* kırık bağlantı */ }
        const bagli = st.isSymbolicLink() || gercek.toLowerCase() !== yol.toLowerCase();
        if (bagli) {
          // Kanonik köke giden bağlantı yinelenmedir; dış kaynağa giden bağlantı platforma özel kaynaktır.
          if (kanonikMi(yol)) baglanti++;
          continue;
        }
        kopya.push(ad);
      }
      if (kopya.length) uyar('Beceri: ' + kopya.length + ' kanonik beceri ' + kural.ad + ' dizininde gerçek kopya; tek kök kuralı gereği gerçek kopya yalnız kanonik ~/.agents/skills altında olmalı (ör. ' + kopya.slice(0, 5).join(', ') + ')');
      if (!kural.baglantiBeklenir && baglanti) uyar('Beceri: ' + baglanti + ' kanonik beceri ' + kural.ad + ' dizininde gereksiz bağlantı; platform kanonik kökü doğrudan okuyor');
      if (kural.baglantiBeklenir) {
        const eksik = [...kanonik].filter((ad) => !existsSync(join(dizin, ad)));
        if (eksik.length) uyar('Beceri: ' + eksik.length + ' kanonik beceri ' + kural.ad + ' dizininde yok: ' + eksik.slice(0, 10).join(', ') + (eksik.length > 10 ? ' …' : ''));
      }
    }
  }

  // Dağıtılan köprü ve talimat kopyası repoyla aynı mı; kopya yoksa uyarı, farklıysa hata.
  function kopruHashDenetle() {
    const kok = join(ev, '.agents', 'agents-tr');
    const ciftler = [...KOPRU_DOSYALARI.map((goreli) => [join('araclar', goreli), goreli]), ['01-yuklenecekler/arac-talimati.md', 'yerel/arac-talimati.md']];
    for (const [depoGoreli, canliGoreli] of ciftler) {
      const depoYolu = join(KOK, depoGoreli);
      const canliYolu = join(kok, canliGoreli);
      const etiket = canliGoreli === 'yerel/arac-talimati.md' ? 'Köprü talimatı kopyası' : 'Köprü kopyası';
      if (!existsSync(canliYolu)) {
        rapor.kopru.push({ dosya: canliGoreli, durum: 'yok' });
        if (SIKI) hata(etiket + ' bulunamadı: ' + canliYolu); else uyar(etiket + ' bulunamadı: ' + canliYolu);
        continue;
      }
      const depoHash = createHash('sha256').update(readFileSync(depoYolu)).digest('hex');
      const canliHash = createHash('sha256').update(readFileSync(canliYolu)).digest('hex');
      if (depoHash !== canliHash) {
        rapor.kopru.push({ dosya: canliGoreli, durum: 'farkli', depo: depoHash.slice(0, 12), canli: canliHash.slice(0, 12) });
        hata(etiket + ' repoyla aynı değil: ' + canliGoreli);
      } else {
        rapor.kopru.push({ dosya: canliGoreli, durum: 'ayni' });
      }
    }
  }

  // MCP sunucusunu kısa süreli başlatır: initialize + tools/list; iki çekirdekte bir de ucuz çağrı.
  function mcpDene({ platform, ad, komut, args, env }, { sema = false } = {}) {
    return new Promise((cozum) => {
      let bitti = false;
      let zaman = null;
      let cocuk = null;
      const bitir = (sonuc) => {
        if (bitti) return;
        bitti = true;
        if (zaman) clearTimeout(zaman);
        try { if (cocuk) cocuk.kill(); } catch { /* süreç kapanmış olabilir */ }
        cozum({ platform, ad, ...sonuc });
      };
      if (!komut) { bitir({ durum: 'atlandi', neden: 'komut yok' }); return; }
      try {
        const kisaYol = process.platform === 'win32' && /\.(cmd|bat)$/i.test(komut);
        const komutParcalari = [komut, ...args].map(String);
        if (kisaYol && komutParcalari.some((p) => /[%\r\n]/.test(p))) { bitir({ durum: 'atlandi', neden: 'güvenli olmayan .cmd argümanı (%)' }); return; }
        cocuk = kisaYol
          ? spawn(process.env.ComSpec || process.env.Comspec || 'cmd.exe', ['/d', '/s', '/c', '"' + komutParcalari.map((p) => '"' + p.replace(/"/g, '""') + '"').join(' ') + '"'], { env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, windowsVerbatimArguments: true })
          : spawn(komut, args, { env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
      } catch (e) { bitir({ durum: 'atlandi', neden: e instanceof Error ? e.message : String(e) }); return; }
      let tampon = '';
      let hataMetni = '';
      const gonder = (nesne) => { try { cocuk.stdin.write(JSON.stringify(nesne) + '\n'); } catch { /* kapanmış olabilir */ } };
      zaman = setTimeout(() => bitir({ durum: 'zamanAsimi', mesaj: 'yanıt yok' }), 20000);
      cocuk.on('error', (e) => bitir({ durum: 'atlandi', neden: e.message }));
      cocuk.on('close', () => { if (!bitti) bitir({ durum: 'atlandi', neden: 'süreç yanıt vermeden kapandı' }); });
      cocuk.stderr.on('data', (d) => { hataMetni = (hataMetni + d).slice(-1500); });
      cocuk.stdout.on('data', (d) => {
        tampon += d;
        let i;
        while ((i = tampon.indexOf('\n')) >= 0) {
          const satir = tampon.slice(0, i).trim();
          tampon = tampon.slice(i + 1);
          if (!satir) continue;
          let m;
          try { m = JSON.parse(satir); } catch { continue; }
          if (m.id === 1) {
            if (m.error) { bitir({ durum: 'hata', mesaj: 'initialize: ' + JSON.stringify(m.error).slice(0, 300) }); return; }
            gonder({ jsonrpc: '2.0', method: 'notifications/initialized' });
            gonder({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
          } else if (m.id === 2) {
            if (m.error) { bitir({ durum: 'hata', mesaj: 'tools/list: ' + JSON.stringify(m.error).slice(0, 300) }); return; }
            const tools = m.result && Array.isArray(m.result.tools) ? m.result.tools : [];
            const araclar = tools.map((t) => t.name);
            if (SIKI && araclar.length === 0) { bitir({ durum: 'hata', mesaj: 'araç listesi boş' }); return; }
            // Şema ölçümünde tools/call yapılmaz: sunucuya yan etki üretmeden yalnız tools/list boyutu ölçülür.
            if (sema) {
              const semaBayt = Buffer.byteLength(JSON.stringify(tools));
              bitir({ durum: 'ok', araclar: araclar.length, semaBayt, semaToken: Math.ceil(semaBayt / 4) });
              return;
            }
            if (ad === 'context-mode') gonder({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'ctx_execute', arguments: { language: 'shell', code: 'echo ok' } } });
            else if (ad === 'yerel-araclar') gonder({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'yerel_durum', arguments: {} } });
            else bitir({ durum: 'ok', araclar: araclar.length });
          } else if (m.id === 3) {
            const metin = m.result && m.result.content && m.result.content[0] ? String(m.result.content[0].text).slice(0, 200) : '';
            if (m.error || (m.result && m.result.isError)) bitir({ durum: 'hata', mesaj: (m.error ? JSON.stringify(m.error) : metin) || 'isError' });
            else bitir({ durum: 'ok', yanit: metin });
          }
        }
      });
      gonder({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'dogrula', version: '1' } } });
    });
  }

  async function canliDenetle() {
    const gorulen = new Set();
    for (const aday of canliAdaylari) {
      const anahtar = aday.platform + '|' + aday.ad;
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      const sonuc = await mcpDene(aday);
      rapor.canli.push(sonuc);
      if (sonuc.durum === 'ok') yaz('Canlı MCP: ' + aday.platform + ' ' + aday.ad + ' -> ok' + (sonuc.araclar !== undefined ? ' (' + sonuc.araclar + ' araç)' : ''));
      else if (sonuc.durum === 'atlandi') { if (SIKI) hata('Canlı MCP atlandı (--siki): ' + aday.platform + ' ' + aday.ad + ' (' + (sonuc.neden || 'ikili yok') + ')'); else uyar('Canlı MCP atlandı: ' + aday.platform + ' ' + aday.ad + ' (' + (sonuc.neden || 'ikili yok') + ')'); }
      else hata('Canlı MCP: ' + aday.platform + ' ' + aday.ad + ' -> ' + sonuc.durum + (sonuc.mesaj ? ': ' + sonuc.mesaj : ''));
    }
  }

  // OpenCode'ta sunucular `mcp.servers` altında ya da doğrudan `mcp` altında adla anahtarlanır.
  const ham = (veri) => {
    const mcp = veri && veri.mcp;
    if (!mcp) return [];
    const deger = mcp.servers && typeof mcp.servers === 'object' ? mcp.servers : mcp;
    return Array.isArray(deger) ? deger.map((t) => [t.name, t]) : Object.entries(deger);
  };
  // Codex TOML: [mcp_servers.<id>] tabloları ve .env alt tabloları; değerler dize/sayı/bool/dizi/inline tablo biçiminde çözülür.
  function codexGirdileri(metin) {
    const deger = (s) => {
      s = s.trim();
      if (s.startsWith("'")) { const son = s.indexOf("'", 1); return son > 0 ? s.slice(1, son) : s.slice(1); }
      if (s.startsWith('"')) {
        const eslesme = /^"(?:\\.|[^"\\])*"/.exec(s);
        if (eslesme) { try { return JSON.parse(eslesme[0]); } catch { return eslesme[0].slice(1, -1); } }
        return s.slice(1);
      }
      if (s.startsWith('true')) return true;
      if (s.startsWith('false')) return false;
      const sayi = /^-?\d+(?:\.\d+)?/.exec(s);
      if (sayi && /^[\s#]/.test(s.slice(sayi[0].length) || ' ')) return Number(sayi[0]);
      if (s.startsWith('[')) return [...s.matchAll(/'(?:[^']*)'|"(?:\\.|[^"\\])*"/g)].map((m) => deger(m[0]));
      if (s.startsWith('{')) {
        const nesne = {};
        for (const m of s.matchAll(/([\w.-]+)\s*=\s*('(?:[^']*)'|"(?:\\.|[^"\\])*")/g)) nesne[m[1]] = deger(m[2]);
        return nesne;
      }
      return s;
    };
    const girdiler = new Map();
    let aktif = null;
    for (const satir of metin.split(/\r?\n/)) {
      const bolum = /^\s*\[mcp_servers\.(?:"([^"]+)"|'([^']+)'|([\w.-]+))(\.env)?\]\s*(?:#.*)?$/.exec(satir);
      if (bolum) {
        const ad = bolum[1] || bolum[2] || bolum[3];
        if (!girdiler.has(ad)) girdiler.set(ad, {});
        aktif = { tanim: girdiler.get(ad), envAlt: !!bolum[4] };
        continue;
      }
      if (/^\s*\[/.test(satir)) { aktif = null; continue; }
      if (!aktif) continue;
      const alan = /^\s*([\w.-]+)\s*=\s*(.+?)\s*$/.exec(satir);
      if (!alan) continue;
      const v = deger(alan[2]);
      if (aktif.envAlt) aktif.tanim.env = { ...(aktif.tanim.env || {}), [alan[1]]: v };
      else aktif.tanim[alan[1]] = v;
    }
    return [...girdiler.entries()];
  }

  const platformlar = [
    ['ZCode', [join(ev, '.zcode', 'cli', 'config.json')], (v) => ham(v), (v, yol) => {
      zcodeKancalariDenetle(v, yol);
      for (const [ad, tanim] of ham(v)) {
        if (!tanim || typeof tanim !== 'object' || Array.isArray(tanim)) continue;
        for (const alan of Object.keys(tanim)) if (!ZCODE_IZINLI_ALANLAR.includes(alan)) hata('ZCode: tanınmayan alan, sunucu yüklenmez (' + ad + '): ' + alan);
      }
    }],
    ['Antigravity', [join(ev, '.gemini', 'config', 'mcp_config.json')], (v) => Object.entries((v && v.mcpServers) || {})],
    ['OpenCode', [join(ev, '.config', 'opencode', 'opencode.jsonc'), join(ev, '.config', 'opencode', 'opencode.json')], (v) => ham(v, 'servers'), (v) => {
      if (v.websearch !== false) hata('OpenCode: websearch kapalı değil (websearch: false olmalı; yerleşik arama ücretli sağlayıcıda HTTP 402 döner)');
    }],
    ['DeepSeek Harness', [join(ev, '.dsh', 'cordis.patch.yml')], null],
    ['VS Code (Copilot)', [join(ev, '.copilot', 'mcp-config.json'), join(ev, 'AppData', 'Roaming', 'Code', 'User', 'mcp.json'), join(ev, 'Library', 'Application Support', 'Code', 'User', 'mcp.json'), join(ev, '.config', 'Code', 'User', 'mcp.json')], (v) => Object.entries((v && (v.mcpServers || v.servers)) || {})],
    ['Qoder', [join(ev, '.qoder', 'settings.json')], (v) => Object.entries((v && v.mcpServers) || {})],
    ['Tencent WorkBuddy', [join(ev, '.codebuddy', '.mcp.json')], (v) => Object.entries((v && v.mcpServers) || {})],
    ['Cline', [join(ev, '.cline', 'data', 'settings', 'cline_mcp_settings.json'), join(ev, '.cline', 'cline_mcp_settings.json'), join(ev, 'AppData', 'Roaming', 'Code', 'User', 'globalStorage', 'saoudrizwan.claude-dev', 'settings', 'cline_mcp_settings.json')], (v) => Object.entries((v && v.mcpServers) || {})],
    ['ChatGPT/Codex', [join(ev, '.codex', 'config.toml')], null],
    ['Gemini CLI', [join(ev, '.gemini', 'settings.json')], (v) => Object.entries((v && v.mcpServers) || {})]
  ];
  for (const [platform, yollar, cikar, ek] of platformlar) {
    if (kapsamDisiMi(platform)) { const not = platform + ': kapsam dışı'; yaz(not); rapor.kapsamDisi.push({ platform, not }); continue; }
    const yol = yollar.find((y) => existsSync(y));
    if (!yol) {
      yaz(platform + ': yapılandırma yok');
      if (SIKI) hata(platform + ': yapılandırma yok (--siki katı mod)');
      continue;
    }
    if (!cikar) {
      girdileriYaz(platform, mcpGirdileriniGecerliYap(platform, platform === 'ChatGPT/Codex' ? codexGirdileri(readFileSync(yol, 'utf8')) : dshGirdileri(readFileSync(yol, 'utf8'))));
      continue;
    }
    const okunan = jsonOku(yol);
    if (okunan.hata) {
      hata(platform + ': yapılandırma çözülemedi (' + yol + '): ' + okunan.hata);
      continue;
    }
    if (!okunan.veri || typeof okunan.veri !== 'object') { yaz(platform + ': yapılandırma yok (dosya boş)'); continue; }
    if (ek) ek(okunan.veri, yol);
    girdileriYaz(platform, mcpGirdileriniGecerliYap(platform, cikar(okunan.veri)));
    // Kapsamdaki platformda kural dosyası sözleşmesi denetlenir; olmayan platformda bu denetim koşmaz.
    const kapsamAnahtari = PLATFORM_ANAHTARI[platform];
    if (kapsamAnahtari) {
      const kuralYolu = join(ev, ...KURAL_DOSYA_GORELI[kapsamAnahtari]);
      const kural = kuralDosyasiDenetle(kapsamAnahtari, kuralYolu);
      if (kural.yok) hata(platform + ': kural dosyası yok: ' + kuralYolu);
      else {
        for (const h of kural.hatalar) hata(h);
        for (const u of kural.uyarilar) uyar(u);
      }
      rapor.kuralDosyalari.push({ platform: kapsamAnahtari, dosya: kuralYolu, bloklar: kural.bloklar, hataSayisi: kural.hatalar.length + (kural.yok ? 1 : 0), yok: kural.yok });
    }
    if (platform === 'ZCode') zcodeTalimatKancasiDenetle(okunan.veri);
  }
  // --sema: etkin stdio sunucularını yan etkisiz tools/list ile ölçer; adlar ve platformlar tekilleştirilir.
  if (SEMA) {
    const gorulen = new Set();
    for (const aday of semaAdaylari) {
      if (gorulen.has(aday.anahtar)) continue;
      gorulen.add(aday.anahtar);
      const sonuc = await mcpDene(aday, { sema: true });
      const kayit = { platform: aday.platform, ad: aday.ad, durum: sonuc.durum, araclar: sonuc.araclar ?? null, bayt: sonuc.semaBayt ?? null, token: sonuc.semaToken ?? null };
      rapor.sema.push(kayit);
      if (sonuc.durum === 'ok') yaz('Şema: ' + aday.ad + ' (' + aday.platform + ') ' + sonuc.araclar + ' araç, ' + sonuc.semaBayt + ' B ≈' + sonuc.semaToken + ' token');
      else uyar('Şema ölçülemedi: ' + aday.ad + ' (' + aday.platform + '): ' + (sonuc.mesaj || sonuc.neden || sonuc.durum));
    }
    const basarili = rapor.sema.filter((s) => s.durum === 'ok');
    if (basarili.length) {
      // Aynı sunucu birden çok platformda farklı argümanlarla görünebilir; toplamda ad başına en büyük şema alınır.
      const tekil = new Map();
      for (const s of basarili) if (!tekil.has(s.ad) || s.bayt > tekil.get(s.ad).bayt) tekil.set(s.ad, s);
      const arac = [...tekil.values()].reduce((t, s) => t + s.araclar, 0);
      const bayt = [...tekil.values()].reduce((t, s) => t + s.bayt, 0);
      rapor.semaToplam = { sunucu: tekil.size, arac, bayt, token: Math.ceil(bayt / 4) };
      yaz('Şema toplam (sunucu adı başına en büyük): ' + tekil.size + ' sunucu, ' + arac + ' araç, ' + bayt + ' B ≈' + rapor.semaToplam.token + ' token');
    }
  }
  // Tarayıcı katmanı kuruluysa Chrome seçimi yapılmış olmalı: geçerli `tarayici.json` ve var olan ayrılan Chrome (KURULUM.md Aşama 3a).
  if (tarayiciKatmaniKurulu) {
    const yol = join(ev, '.agents', 'tarayici.json');
    if (!existsSync(yol)) hata('Tarayıcı: tarayici.json yok (' + yol + '); KURULUM.md Aşama 3a ile Chrome seçimi yapılmalı');
    else {
      try {
        const config = configDogrula(JSON.parse(readFileSync(yol, 'utf8').replace(/^\uFEFF/, '')));
        if (existsSync(config.uygulama)) {
          rapor.tarayici = { durum: 'ok', uygulama: config.uygulama, chromePortlari: config.chromePortlari };
          yaz('Tarayıcı: ayrılan Chrome ' + config.uygulama + '; Chrome portları ' + config.chromePortlari.alt + '-' + config.chromePortlari.ust);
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
      yaz('Yerel araç ' + ad + ': ' + (e instanceof Error ? e.message : String(e)));
      continue;
    }
    yaz('Yerel araç ' + ad + ': ' + (arac ? 'bulundu (' + arac.yol + ')' : 'bulunamadı (PATH ya da ' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ')'));
  }
  beceriRaporu();
  beceriCogaltmaDenetle();
  kopruHashDenetle();
  if (process.argv.includes('--canli')) await canliDenetle();
  const temizlik = rapor.temizlik;
  if (temizlik.adaylar.length || temizlik.korunanlar.length) {
    yaz('Temizlik: ' + temizlik.adaylar.length + ' aday (karar bekliyor), ' + temizlik.korunanlar.length + ' korunan');
    for (const a of temizlik.adaylar) yaz('Temizlik adayı: ' + a.platform + ' ' + a.ad + ' — ' + a.neden + (a.etkin ? '' : ' (kapalı)'));
    for (const k of temizlik.korunanlar) yaz('Temizlik korunan: ' + k.platform + ' ' + k.ad + ' — ' + k.neden);
  } else {
    yaz('Temizlik: aday yok');
  }
  yaz('Ortam denetimi bitti.');
}

if (process.argv.includes('--cevre') || process.argv.includes('--canli') || SEMA) await cevreDenetle();

gizliTara();

if (JSON_CIKTISI) {
  console.log(JSON.stringify(rapor, null, 2));
} else if (hatalar.length) {
  console.error('Doğrulama başarısız (' + hatalar.length + '):');
  for (const h of hatalar) console.error(' - ' + h);
}
if (hatalar.length) process.exit(1);
if (!JSON_CIKTISI) console.log('Doğrulama geçti: ' + mdDosyalari.length + ' belge; damga, katalog, tag, TR-EN paritesi, yapı tablosu, bağlantı ve araç adı denetimi temiz; anayasa ' + anayasaKarakter + '/' + ANAYASA_KARAKTER_SINIRI + ' kod noktası');
