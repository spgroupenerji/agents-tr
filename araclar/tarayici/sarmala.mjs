import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configDosyadanOku, gercekOrtam, tarayiciOlustur } from './cekirdek.mjs';
import { gecikmeliKopru } from './kopru.mjs';

export const SAHIP_CHROME_DEVTOOLS = 'chrome-devtools';
export const GUNCELLEME_KAPATMA_ENV = 'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS';

function hata(mesaj) {
  console.error('Sarmalayıcı: ' + mesaj);
  process.exit(1);
}

// Komutu önce Node'un kendi dizininde, sonra PATH'te ve Windows npm genel dizininde, en son bilinen yönetim dizinlerinde arar; GUI'den başlayan ajanlar kabuk PATH'ini görmez.
export function komutYoluBul(ad, { env = process.env, kok = os.homedir(), platform = process.platform, varMi = fs.existsSync } = {}) {
  const dizinler = [path.dirname(process.execPath), ...(env.PATH || '').split(path.delimiter), platform === 'win32' && env.APPDATA ? path.join(env.APPDATA, 'npm') : '', '/opt/homebrew/bin', '/usr/local/bin'];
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

// chrome-devtools-mcp bayrakları: yalnız köprüye bağlanma, kullanım istatistiği ve CrUX veri paylaşımı kapalı, isteğe bağlı slim/headless ve config ekleri.
export function mcpArgumanlari(config, kopruPort, ekler = []) {
  const args = ['--browserUrl', 'http://127.0.0.1:' + kopruPort, '--no-usage-statistics'];
  if (!ekler.includes('--performance-crux')) args.push('--no-performance-crux');
  if (config.slim && !args.includes('--slim') && !ekler.includes('--slim')) args.push('--slim');
  if (config.headless && !args.includes('--headless') && !ekler.includes('--headless')) args.push('--headless');
  for (const arguman of config.ekArgumanlar) {
    if (!args.includes(arguman) && !ekler.includes(arguman)) args.push(arguman);
  }
  return [...args, ...ekler];
}

// Köprüyü port aralığındaki ilk gerçekten boş porta oturtur; iki sarmalayıcı aynı anda başlarsa sonrakini bir sonrakine kaydırır.
async function kopruDinle(sunucu, aralik, dinleyici) {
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
  throw new Error('Köprü için boş port kalmadı: ' + aralik.alt + '-' + aralik.ust);
}

async function ana() {
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const config = configDosyadanOku(kok);
  const ortam = gercekOrtam();
  const denetci = tarayiciOlustur({ config, kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam });
  const sunucu = gecikmeliKopru({ gercekPortAl: async () => (await denetci.ac({ sahip: SAHIP_CHROME_DEVTOOLS })).port });
  const kopruPort = await kopruDinle(sunucu, config.portAraligi, await ortam.dinleyiciler());
  const komut = chromeDevtoolsKomutu(config);
  const cocuk = spawn(komut.komut, [...komut.args, ...mcpArgumanlari(config, kopruPort, process.argv.slice(2))], {
    stdio: 'inherit',
    env: { ...process.env, [GUNCELLEME_KAPATMA_ENV]: '1' }
  });
  for (const sinyal of ['SIGINT', 'SIGTERM']) {
    process.on(sinyal, () => {
      if (!cocuk.killed) cocuk.kill(sinyal);
    });
  }
  cocuk.on('error', (e) => hata('MCP başlatılamadı: ' + e.message));
  cocuk.on('exit', (kod) => process.exit(kod === null ? 1 : kod));
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  ana().catch((e) => hata(e instanceof Error ? e.message : String(e)));
}
