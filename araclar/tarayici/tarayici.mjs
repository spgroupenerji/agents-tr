#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSON_GIRINTI, argumanlariCoz, configDosyadanOku, gercekOrtam, kisayolSil, kisayolTanimi, kisayolYaz, tarayiciOlustur } from './cekirdek.mjs';
import { agentBrowserKomutu, chromeDevtoolsKomutu, cdpAdresi, oturumAdi, abKomutArgumanlari, cdKomutArgumanlari, cdOturumKimligi, cdBaslatArgumanlari, disaridaKomutBaslat } from './komut.mjs';

const OTURUM_BEKLEME_MS = 100;
const OTURUM_BEKLEME_SINIRI_MS = 12000;
const AB_YASAK_KOMUTLAR = Object.freeze(['connect']);
const CD_YASAK_KOMUTLAR = Object.freeze(['start']);

function sonSatirJson(metin) {
  const satirlar = String(metin || '').trim().split(/\r?\n/).filter(Boolean);
  for (let i = satirlar.length - 1; i >= 0; i--) {
    try {
      return JSON.parse(satirlar[i]);
    } catch {
      // önceki satır denenir
    }
  }
  return null;
}

function bekle(ms) {
  return new Promise((cozum) => setTimeout(cozum, ms));
}

function cikisKodu(sonuc, ad) {
  if (sonuc.error) throw new Error(ad + ' çalıştırılamadı: ' + sonuc.error.message);
  process.exitCode = sonuc.status === null ? 1 : sonuc.status;
}

async function abKomutu(ham) {
  const args = [...ham];
  let oturum = '';
  if (args[0] === '--oturum') {
    oturum = args[1] || '';
    args.splice(0, 2);
  }
  if (!args.length) throw new Error('Kullanım: tarayici.mjs ab [--oturum ad] <agent-browser komutu>');
  const ab = agentBrowserKomutu({ platform: process.platform });
  if (['--help', '-h', '--version', '-V'].includes(args[0])) {
    cikisKodu(spawnSync(ab.komut, [...ab.args, ...args], { stdio: 'inherit', windowsHide: true }), 'agent-browser');
    return;
  }
  if (AB_YASAK_KOMUTLAR.includes(args[0])) throw new Error('agent-browser sarmalayıcısı bu komutu kabul etmez: ' + args[0]);
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const denetci = tarayiciOlustur({ config: configDosyadanOku(kok), kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam: gercekOrtam() });
  const hedef = await denetci.ac({});
  const cdp = cdpAdresi(hedef.host, hedef.port);
  const ad = oturumAdi(process.env, oturum);
  let bilgi = spawnSync(ab.komut, [...ab.args, '--session', ad, 'session', 'info', '--json'], { encoding: 'utf8', windowsHide: true });
  let veri = sonSatirJson(bilgi.stdout);
  let aktif = Boolean(veri && veri.data && veri.data.active === true);
  let daemonPid = Number((veri && veri.data && veri.data.pid) || 0);
  if (!aktif) {
    disaridaKomutBaslat(ab.komut, [...ab.args, '--session', ad, '--cdp', cdp, 'tab'], { platform: process.platform });
    const bitis = Date.now() + OTURUM_BEKLEME_SINIRI_MS;
    while (Date.now() < bitis) {
      await bekle(OTURUM_BEKLEME_MS);
      bilgi = spawnSync(ab.komut, [...ab.args, '--session', ad, 'session', 'info', '--json'], { encoding: 'utf8', windowsHide: true });
      veri = sonSatirJson(bilgi.stdout);
      aktif = Boolean(veri && veri.data && veri.data.active === true);
      if (aktif) {
        daemonPid = Number(veri.data.pid || 0);
        break;
      }
    }
    if (!aktif) throw new Error('agent-browser oturumu başlatılamadı: ' + ad);
  }
  if (daemonPid) await denetci.ac({ sahip: 'ab-' + daemonPid });
  const sonuc = spawnSync(ab.komut, [...ab.args, ...abKomutArgumanlari(ad, cdp, args)], { stdio: 'inherit', windowsHide: true });
  cikisKodu(sonuc, 'agent-browser');
}

async function cdKomutu(ham) {
  const args = [...ham];
  let oturum = '';
  if (args[0] === '--oturum') {
    oturum = args[1] || '';
    args.splice(0, 2);
  }
  if (!args.length) throw new Error('Kullanım: tarayici.mjs cd [--oturum ad] <chrome-devtools komutu>');
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const config = configDosyadanOku(kok);
  const cd = chromeDevtoolsKomutu(config, { platform: process.platform });
  if (['--help', '-h', '--version', '-V'].includes(args[0])) {
    cikisKodu(spawnSync(cd.komut, [...cd.args, ...args], { stdio: 'inherit', windowsHide: true }), 'chrome-devtools');
    return;
  }
  if (CD_YASAK_KOMUTLAR.includes(args[0])) throw new Error('chrome-devtools sarmalayıcısı bu komutu kabul etmez: ' + args[0]);
  const kimlik = cdOturumKimligi(oturumAdi(process.env, oturum));
  if (args[0] === 'stop' || args[0] === 'status') {
    cikisKodu(spawnSync(cd.komut, [...cd.args, ...cdKomutArgumanlari(kimlik, args)], { stdio: 'inherit', windowsHide: true }), 'chrome-devtools');
    return;
  }
  const denetci = tarayiciOlustur({ config, kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam: gercekOrtam() });
  const hedef = await denetci.ac({});
  const cdp = cdpAdresi(hedef.host, hedef.port);
  const beklenen = '--browser-url=' + cdp + '/';
  const durumOku = () => {
    const sonuc = spawnSync(cd.komut, [...cd.args, 'status', '--sessionId', kimlik], { encoding: 'utf8', windowsHide: true });
    const metin = String(sonuc.stdout || '') + String(sonuc.stderr || '');
    const pid = Number((/pid=(\d+)/.exec(metin) || [])[1] || 0);
    const uygun = metin.includes('daemon is running') && metin.includes(beklenen) && metin.includes('--no-performance-crux') && metin.includes('--no-usage-statistics');
    return { metin, pid, uygun };
  };
  let durum = durumOku();
  if (!durum.uygun) {
    if (durum.metin.includes('daemon is running')) spawnSync(cd.komut, [...cd.args, 'stop', '--sessionId', kimlik], { stdio: 'ignore', windowsHide: true });
    const baslat = cdBaslatArgumanlari({ sessionId: kimlik, cdpUrl: cdp, arkaPlanSekmeleri: config.arkaPlanSekmeleri });
    disaridaKomutBaslat(cd.komut, [...cd.args, ...baslat], { platform: process.platform, env: { CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1', CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1' } });
    const bitis = Date.now() + OTURUM_BEKLEME_SINIRI_MS;
    while (Date.now() < bitis) {
      await bekle(OTURUM_BEKLEME_MS);
      durum = durumOku();
      if (durum.uygun) break;
    }
    if (!durum.uygun) throw new Error('chrome-devtools daemon başlatılamadı: ' + kimlik);
  }
  if (durum.pid) await denetci.ac({ sahip: 'cd-' + durum.pid });
  const sonuc = spawnSync(cd.komut, [...cd.args, ...cdKomutArgumanlari(kimlik, args)], { stdio: 'inherit', windowsHide: true });
  cikisKodu(sonuc, 'chrome-devtools');
}

// Komut satırı girişi: TARAYICI_KOK ortam değişkeni config ve kayıt dosyalarının kökünü değiştirir (test için); `kisayol` tanımı basar, yazar ya da siler.
async function ana() {
  const ham = process.argv.slice(2);
  if (ham[0] === 'ab') return abKomutu(ham.slice(1));
  if (ham[0] === 'cd') return cdKomutu(ham.slice(1));
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const ayar = argumanlariCoz(ham);
  let sonuc;
  if (ayar.komut === 'kisayol') {
    const tanim = kisayolTanimi(configDosyadanOku(kok), { yer: ayar.yer, port: ayar.port });
    if (ayar.plan) sonuc = tanim;
    else if (ayar.sil) sonuc = kisayolSil(tanim);
    else sonuc = await kisayolYaz(tanim);
  } else {
    const denetci = tarayiciOlustur({ config: configDosyadanOku(kok), kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam: gercekOrtam() });
    sonuc = ayar.komut === 'ac' ? await denetci.ac(ayar) : ayar.komut === 'kapat' ? await denetci.kapat(ayar) : await denetci.durum();
  }
  process.stdout.write(JSON.stringify(sonuc, null, JSON_GIRINTI) + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  ana().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  });
}
