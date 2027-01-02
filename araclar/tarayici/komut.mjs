import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AJAN_ENV = 'TARAYICI_AJAN';
export const VARSAYILAN_OTURUM = 'varsayilan';
const YASAK_AB_BAYRAKLARI = Object.freeze(['--cdp', '--auto-connect', '--provider', '--session', '--session-name', '--namespace', '--profile', '--executable-path', '--engine']);

// Komutu PATH'te, Node dizininde, Windows npm genel dizininde, kullanıcı .local/bin ve uv araç dizininde, en son bilinen yönetim dizinlerinde arar; GUI'den başlayan ajanlar kabuk PATH'ini görmez.
export function komutYoluBul(ad, { env = process.env, kok = os.homedir(), platform = process.platform, varMi = fs.existsSync } = {}) {
  const uvDizini = typeof env.UV_TOOL_BIN_DIR === 'string' && env.UV_TOOL_BIN_DIR.trim() ? env.UV_TOOL_BIN_DIR : '';
  const dizinler = [...(env.PATH || '').split(path.delimiter), path.dirname(process.execPath), platform === 'win32' && env.APPDATA ? path.join(env.APPDATA, 'npm') : '', path.join(kok, '.local', 'bin'), uvDizini, '/opt/homebrew/bin', '/usr/local/bin'];
  const nvm = path.join(kok, '.nvm', 'versions', 'node');
  if (platform !== 'win32' && varMi(nvm)) {
    for (const surum of fs.readdirSync(nvm).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))) dizinler.push(path.join(nvm, surum, 'bin'));
  }
  const uzantilar = platform === 'win32' ? ['.cmd', '.exe', '.bat', ''] : [''];
  for (const dizin of dizinler) {
    if (!dizin) continue;
    for (const uzanti of uzantilar) {
      const yol = path.join(dizin, ad + uzanti);
      if (varMi(yol)) return yol;
    }
  }
  return '';
}

// npm'in ürettiği .cmd kısayolunun işaret ettiği exe ya da JavaScript hedefini çıkarır.
export function shimHedefi(yol) {
  const metin = fs.readFileSync(yol, 'utf8');
  const eslesme = metin.match(/node_modules[\\/][^"\r\n]+?\.(?:exe|js)/i);
  return eslesme ? path.join(path.dirname(yol), ...eslesme[0].split(/[\\/]/)) : '';
}

export function shimIcinScript(yol) {
  const hedef = shimHedefi(yol);
  return /\.js$/i.test(hedef) ? hedef : '';
}

export function agentBrowserKomutu(secenekler = {}) {
  const platform = secenekler.platform || process.platform;
  const yol = komutYoluBul('agent-browser', secenekler);
  if (!yol) throw new Error('agent-browser komutu bulunamadı; npm i -g agent-browser@<sürüm> ile kurun');
  if (platform === 'win32' && /\.cmd$/i.test(yol)) {
    const hedef = shimHedefi(yol);
    if (!hedef) throw new Error('agent-browser kısayolundan ikili çözülemedi: ' + yol);
    return { komut: hedef, args: [] };
  }
  return { komut: yol, args: [] };
}

export function chromeDevtoolsKomutu(config, secenekler = {}) {
  const platform = secenekler.platform || process.platform;
  const yol = komutYoluBul('chrome-devtools', secenekler);
  if (!yol) throw new Error('chrome-devtools komutu bulunamadı; npm i -g chrome-devtools-mcp@<sürüm> ile kurun');
  if (platform === 'win32' && /\.cmd$/i.test(yol)) {
    const script = shimIcinScript(yol);
    if (script) return { komut: process.execPath, args: [script] };
    throw new Error('chrome-devtools .cmd kısayolundan Node betiği çözülemedi: ' + yol);
  }
  return { komut: yol, args: [] };
}

export function oturumAdi(env = process.env, istek = '') {
  const acik = typeof istek === 'string' ? istek.trim() : '';
  const ortam = typeof env[AJAN_ENV] === 'string' ? env[AJAN_ENV].trim() : '';
  const zcode = env.ZCODE_APP_VERSION ? 'zcode' : '';
  const ham = acik || ortam || zcode || VARSAYILAN_OTURUM;
  return ham.replace(/[^\w-]/g, '-').slice(0, 48) || VARSAYILAN_OTURUM;
}

export function tabGoneMu(metin) {
  return /tab_gone|bound tab is gone/i.test(String(metin || ''));
}

export function komutAdi(args = []) {
  for (const arg of args) {
    if (typeof arg === 'string' && arg && !arg.startsWith('-')) return arg;
  }
  return '';
}

// Yalnız başarısız komutta ve tab_gone hatasında kurtarma yapılır; başarılı çıktıdaki sayfa metni kurtarmayı tetiklemez.
export function kurtarilabilirMi(sonuc, args = []) {
  if (!sonuc || sonuc.error || sonuc.status === 0) return false;
  if (komutAdi(args) === 'tab' || args.includes('--no-pin-tab')) return false;
  return tabGoneMu(sonuc.stderr) || tabGoneMu(sonuc.stdout);
}

export function cdKiraSahibi(kimlik, port, pid) {
  return 'cd-' + kimlik + '-' + port + '-' + pid;
}

export function cdSahipPid(sahipler, kimlik, port) {
  const onek = cdKiraSahibi(kimlik, port, '');
  for (const sahip of sahipler || []) {
    const metin = String(sahip);
    if (!metin.startsWith(onek)) continue;
    const pid = Number(metin.slice(onek.length));
    if (Number.isInteger(pid) && pid > 0) return pid;
  }
  return 0;
}

export function cdpAdresi(host, port) {
  const h = host && host !== '127.0.0.1' ? (String(host).includes(':') ? '[' + host + ']' : String(host)) : '127.0.0.1';
  return 'http://' + h + ':' + port;
}

export function abKomutArgumanlari(oturum, cdpUrl, kullaniciArgs = []) {
  const yasak = kullaniciArgs.find((a) => typeof a === 'string' && YASAK_AB_BAYRAKLARI.some((f) => a === f || a.startsWith(f + '=')));
  if (yasak) throw new Error('agent-browser sarmalayıcısı bu bayrağı kabul etmez: ' + yasak);
  const pin = kullaniciArgs.includes('--pin-tab') || kullaniciArgs.includes('--no-pin-tab') ? [] : ['--pin-tab'];
  return ['--session', oturum, '--cdp', cdpUrl, ...pin, ...kullaniciArgs];
}

export function cdOturumKimligi(oturum) {
  return createHash('sha256').update('agents-tr:' + oturum).digest('hex').slice(0, 32);
}

export function cdKomutArgumanlari(sessionId, kullaniciArgs = []) {
  const yasak = kullaniciArgs.find((a) => typeof a === 'string' && (a === '--sessionId' || a.startsWith('--sessionId=') || a === '--session-id' || a.startsWith('--session-id=')));
  if (yasak) throw new Error('chrome-devtools sarmalayıcısı bu bayrağı kabul etmez: ' + yasak);
  return ['--sessionId', sessionId, ...kullaniciArgs];
}

export function cdBaslatArgumanlari({ sessionId, cdpUrl, arkaPlanSekmeleri = true }) {
  const args = ['start', '--sessionId', sessionId, '--browserUrl', cdpUrl, '--performanceCrux=false', '--usageStatistics=false'];
  if (arkaPlanSekmeleri) args.push('--backgroundNewPages=true');
  return args;
}

// Windows komut satırı kuralı: boşluk ya da tırnak içeren argümanı kaçışlı tırnak içine alır.
export function winArgumanKacis(arg) {
  const s = String(arg);
  if (!/[\s"]/.test(s)) return s;
  let sonuc = '"';
  let ters = 0;
  for (const ch of s) {
    if (ch === '\\') { ters++; continue; }
    if (ch === '"') { sonuc += '\\'.repeat(ters * 2) + '\\"'; ters = 0; continue; }
    sonuc += '\\'.repeat(ters) + ch;
    ters = 0;
  }
  return sonuc + '\\'.repeat(ters * 2) + '"';
}

function psKacis(metin) {
  return String(metin).replace(/'/g, "''");
}

function wmiKomutSatiri(uygulama, args) {
  return [uygulama, ...args].map(winArgumanKacis).join(' ');
}

function powershellYolu(env = process.env) {
  const bulunan = komutYoluBul('powershell', { env, platform: 'win32' });
  if (bulunan) return bulunan;
  const kok = typeof env.SystemRoot === 'string' && env.SystemRoot.trim() ? env.SystemRoot.trim() : 'C:\\Windows';
  const yedek = path.join(kok, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return fs.existsSync(yedek) ? yedek : 'powershell';
}

function wmiCalistir(komutSatiri) {
  const ps = "$ProgressPreference='SilentlyContinue'; $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='" + psKacis(komutSatiri) + "'}; if ($r.ReturnValue -ne 0) { throw 'WMI süreç oluşturamadı: ' + $r.ReturnValue }; Write-Output $r.ProcessId";
  const kod = Buffer.from(ps, 'utf16le').toString('base64');
  try {
    const cikti = execFileSync(powershellYolu(), ['-NoProfile', '-NonInteractive', '-EncodedCommand', kod], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 15000 });
    return String(cikti).trim();
  } catch (e) {
    throw new Error('WMI başlatma başarısız: ' + (e.stderr ? String(e.stderr).trim() : e.message));
  }
}

function wmiBaslat(uygulama, args, { env = null } = {}) {
  let komutSatiri;
  if (env && Object.keys(env).length) {
    const disarida = path.join(path.dirname(fileURLToPath(import.meta.url)), 'disarida.mjs');
    const envArgs = [];
    for (const [k, v] of Object.entries(env)) envArgs.push('--env', k + '=' + v);
    komutSatiri = wmiKomutSatiri(process.execPath, [disarida, ...envArgs, '--', uygulama, ...args]);
  } else {
    komutSatiri = wmiKomutSatiri(uygulama, args);
  }
  const cikti = wmiCalistir(komutSatiri);
  const pid = Number(cikti.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).pop());
  return Number.isInteger(pid) && pid > 0 ? pid : 0;
}

function canliMi(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// Chrome gibi uzun ömürlü bir süreci başlatır: Windows'ta fastsh iş ağacının dışına WMI ile çıkar, POSIX'te detached bırakır.
function posixCalistirilabilirMi(uygulama) {
  try {
    fs.accessSync(uygulama, fs.constants.X_OK);
  } catch (e) {
    throw new Error('Başlatılacak uygulama bulunamadı ya da çalıştırılamıyor: ' + uygulama + ' (' + (e.code || e.message) + ')');
  }
}

export function disaridaBaslat(uygulama, args, { platform = process.platform, env = null } = {}) {
  if (platform === 'win32') {
    const pid = wmiBaslat(uygulama, args, { env });
    if (!pid) throw new Error('WMI başlatma PID döndürmedi: ' + uygulama);
    return { pid, ciktiMi: () => !canliMi(pid) };
  }
  posixCalistirilabilirMi(uygulama);
  const durum = { hata: null };
  const cocuk = spawn(uygulama, args, { detached: true, stdio: 'ignore', env: env ? { ...process.env, ...env } : process.env });
  cocuk.on('error', (e) => { durum.hata = e; });
  cocuk.unref();
  return { pid: cocuk.pid, ciktiMi: () => durum.hata !== null || cocuk.exitCode !== null || cocuk.signalCode !== null };
}

// CLI arka plan sunucusunu (agent-browser/chrome-devtools daemon) başlatır; dönüşte süreç çalışmaya devam eder.
export function disaridaKomutBaslat(uygulama, args, { platform = process.platform, env = {} } = {}) {
  if (platform === 'win32') {
    const pid = wmiBaslat(uygulama, args, { env });
    if (!pid) throw new Error('WMI başlatma PID döndürmedi: ' + uygulama);
    return;
  }
  posixCalistirilabilirMi(uygulama);
  const cocuk = spawn(uygulama, args, { detached: true, stdio: 'ignore', env: { ...process.env, ...env } });
  cocuk.on('error', (e) => { process.stderr.write('[tarayici] arka plan başlatma hatası: ' + e.message + '\n'); });
  cocuk.unref();
}
