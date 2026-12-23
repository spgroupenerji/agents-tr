import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KOPRU_GENISLIGI, configDosyadanOku, gercekOrtam, tarayiciOlustur } from './cekirdek.mjs';
import { gecikmeliKopru } from './kopru.mjs';

export const SAHIP_CHROME_DEVTOOLS = 'chrome-devtools';
export const AJAN_ENV = 'TARAYICI_AJAN';
export const GUNCELLEME_KAPATMA_ENV = 'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS';

// Kira sahibi ajan + süreç kimliğidir: iki ajan aynı sabit adı paylaşmaz, ölen oturumun kirası PID'den budanabilir.
// Ad yalnız harf, rakam, tire ve nokta taşır; `:` Windows profil yolunu kırar.
export function sahipAdi(ajan = process.env[AJAN_ENV], pid = process.pid) {
  const temel = (typeof ajan === 'string' && ajan.trim() ? ajan.trim() : 'mcp').replace(/[^\w.-]/g, '-').slice(0, 48) || 'mcp';
  return temel + '-' + pid;
}

function hata(mesaj) {
  console.error('Sarmalayıcı: ' + mesaj);
  process.exit(1);
}

// Komutu önce PATH'te, Node dizininde, Windows npm genel dizininde, kullanıcı .local/bin (uv ikilileri) ve uv araç dizininde, en son bilinen yönetim dizinlerinde arar; GUI'den başlayan ajanlar kabuk PATH'ini görmez.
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

// npm'in ürettiği .cmd kısayolunun işaret ettiği JavaScript dosyasını çıkarır; cmd.exe katmanı olmadan doğrudan Node ile çalıştırılır.
export function shimIcinScript(yol) {
  const eslesme = fs.readFileSync(yol, 'utf8').match(/node_modules[\\/][\w@./\\-]+?\.js/);
  return eslesme ? path.join(path.dirname(yol), ...eslesme[0].split(/[\\/]/)) : '';
}

// chrome-devtools-mcp'yi sabit sürümle başlatacak komutu belirler: config'deki yol, kurulu komut, en son sürümlü npx.
export function chromeDevtoolsKomutu(config, secenekler = {}) {
  const platform = secenekler.platform || process.platform;
  if (config.chromeDevtoolsYolu) return { komut: process.execPath, args: [config.chromeDevtoolsYolu] };
  const kurulu = komutYoluBul('chrome-devtools-mcp', secenekler);
  if (kurulu) {
    const script = platform === 'win32' ? shimIcinScript(kurulu) : kurulu;
    return script ? { komut: process.execPath, args: [script] } : { komut: 'cmd', args: ['/c', kurulu] };
  }
  const npx = komutYoluBul('npx', secenekler) || 'npx';
  const sabitli = ['-y', 'chrome-devtools-mcp@' + config.chromeDevtoolsSurum];
  return platform === 'win32' ? { komut: 'cmd', args: ['/c', npx, ...sabitli] } : { komut: npx, args: sabitli };
}

// Ajanın köprü aralığı: bilinen kimlik kendi ardışık KOPRU_GENISLIGI portunu, bilinmeyen ya da boş kimlik genel aralığı alır.
export function kopruAraligi(config, ajan) {
  const bas = Object.hasOwn(config.kopruBaslangiclari, ajan) ? config.kopruBaslangiclari[ajan] : 0;
  return bas ? { alt: bas, ust: bas + KOPRU_GENISLIGI - 1 } : config.genelKopruPortlari;
}

// Taşan oturumlar kendi ajan aralığı dolunca KURULUM §0/2'deki genel köprü aralığına düşer.
export function kopruAranacakAraliklar(config, ajan) {
  const kendi = kopruAraligi(config, ajan);
  const genel = config.genelKopruPortlari;
  return kendi.alt === genel.alt && kendi.ust === genel.ust ? [kendi] : [kendi, genel];
}

// chrome-devtools-mcp bayrakları: yalnız köprüye bağlanma, kullanım istatistiği ve CrUX veri paylaşımı kapalı, arka plan sekmeleri, isteğe bağlı slim/headless ve config ekleri.
export function mcpArgumanlari(config, kopruPort, ekler = []) {
  const args = ['--browserUrl', 'http://127.0.0.1:' + kopruPort, '--no-usage-statistics'];
  if (!ekler.includes('--performance-crux')) args.push('--no-performance-crux');
  // Sayfa kimliği yönlendirmesi eşzamanlı ajanların ayrışmasını taşır; MCP'nin varsayılanına güvenmek yerine açıkça verilir.
  if (!args.includes('--pageIdRouting') && !ekler.includes('--pageIdRouting') && !config.ekArgumanlar.includes('--no-page-id-routing')) args.push('--pageIdRouting');
  if (config.arkaPlanSekmeleri && !args.includes('--backgroundNewPages') && !ekler.includes('--backgroundNewPages')) args.push('--backgroundNewPages');
  if (config.slim && !args.includes('--slim') && !ekler.includes('--slim')) args.push('--slim');
  if (config.headless && !args.includes('--headless') && !ekler.includes('--headless')) args.push('--headless');
  for (const arguman of config.ekArgumanlar) {
    if (!args.includes(arguman) && !ekler.includes(arguman)) args.push(arguman);
  }
  return [...args, ...ekler];
}

// Köprüyü verilen aralıklardaki ilk gerçekten boş porta oturtur; ajan aralığı doluysa genel aralığa taşar.
export async function kopruDinle(sunucu, araliklar, dinleyici) {
  const liste = Array.isArray(araliklar) ? araliklar : [araliklar];
  for (const aralik of liste) {
    for (let port = aralik.alt; port <= aralik.ust; port++) {
      if (dinleyici.has(port)) continue;
      const sonuc = await new Promise((cozum) => {
        const dinlendi = () => {
          sunucu.removeListener('error', dinlemedi);
          cozum(null);
        };
        const dinlemedi = (e) => {
          sunucu.removeListener('listening', dinlendi);
          cozum(e);
        };
        sunucu.once('error', dinlemedi);
        sunucu.once('listening', dinlendi);
        sunucu.listen(port, '127.0.0.1');
      });
      if (!sonuc) return port;
      if (sonuc.code !== 'EADDRINUSE') throw new Error('Köprü dinleyemedi (' + port + '): ' + sonuc.message);
    }
  }
  throw new Error('Köprü için boş port kalmadı: ' + liste.map((a) => a.alt + '-' + a.ust).join(', '));
}

async function ana() {
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const config = configDosyadanOku(kok);
  const ortam = gercekOrtam();
  const sahip = sahipAdi();
  let kira = null;
  const denetci = tarayiciOlustur({ config, kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam });
  const sunucu = gecikmeliKopru({ gercekPortAl: async () => (kira = await denetci.ac({ sahip })) });
  const kopruPort = await kopruDinle(sunucu, kopruAranacakAraliklar(config, (process.env[AJAN_ENV] || '').trim()), await ortam.dinleyiciler());
  const komut = chromeDevtoolsKomutu(config);
  const cocuk = spawn(komut.komut, [...komut.args, ...mcpArgumanlari(config, kopruPort, process.argv.slice(2))], {
    stdio: 'inherit',
    env: { ...process.env, [GUNCELLEME_KAPATMA_ENV]: '1' }
  });
  let kapaniyor = false;
  // MCP kapanınca tarayıcı açık kalır; yalnız bu oturumun kirasi bırakılır, başka ajanın örneği kapatılmaz.
  const bitir = async (kod) => {
    if (kapaniyor) return;
    kapaniyor = true;
    if (kira) {
      try {
        await denetci.kiraBirak({ pid: kira.pid, sahip });
      } catch (e) {
        console.error('Sarmalayıcı: kira bırakılamadı: ' + (e instanceof Error ? e.message : String(e)));
      }
    }
    process.exit(kod);
  };
  let sinyalSayaci = 0;
  for (const sinyal of ['SIGINT', 'SIGTERM']) {
    process.on(sinyal, () => {
      sinyalSayaci++;
      if (sinyalSayaci === 1 && !cocuk.killed) {
        cocuk.kill(sinyal);
        // Yükseltme: kısa sürede kapanmazsa zorla bitir; Windows'ta süreç ağacı (cmd/npx torunları).
        setTimeout(() => {
          if (cocuk.exitCode === null && !cocuk.killed) {
            if (process.platform === 'win32' && cocuk.pid) {
              try { spawn('taskkill', ['/PID', String(cocuk.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch { /* yoksay */ }
            }
            cocuk.kill('SIGKILL');
          }
          bitir(1);
        }, 3000).unref?.();
      } else if (sinyalSayaci >= 2) {
        bitir(1);
      }
    });
  }
  sunucu.on('error', (e) => console.error('Sarmalayıcı: köprü sunucu hatası: ' + e.message));
  cocuk.on('error', async (e) => { console.error('Sarmalayıcı: MCP başlatılamadı: ' + e.message); await bitir(1); });
  cocuk.on('exit', (kod) => { bitir(kod === null ? 1 : kod); });
}

import { realpathSync } from 'node:fs';
function ayniDosyaMi(a, b) { const norm = (x) => { try { return realpathSync(x); } catch { return path.resolve(x); } }; const ka = norm(a), kb = norm(b); return process.platform === 'win32' || process.platform === 'darwin' ? ka.toLowerCase() === kb.toLowerCase() : ka === kb; }
if (process.argv[1] && ayniDosyaMi(process.argv[1], fileURLToPath(import.meta.url))) {
  ana().catch((e) => hata(e instanceof Error ? e.message : String(e)));
}
