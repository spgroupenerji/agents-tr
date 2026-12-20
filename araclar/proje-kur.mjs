#!/usr/bin/env node
// Proje kataloğunu (araclar/proje-kur/katalog.json) çalıştırılabilir adımlarla kurar:
// kopyala, pip, npm, indir, mcp, komut, sablon, kural, kanca; ardından dosya/komut/json/mcp/icerik doğrulaması yapar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  depoKoku,
  klonla,
  manifestOku,
  manifestYaz,
  manifestKayitTuru,
  sahipler,
  beceriDiziniMi,
  beceriDizinleri,
  beceriBul,
  beceriKopyala,
  ozetDegistiMi,
  beceriAdiGecerliMi
} from './skills-yukle.mjs';

// Windows'ta npm/npx bir .cmd kısayoludur; kabuksuz execFileSync onu çalıştıramaz (ENOENT/EINVAL). Node ile paketin cli girişini sürmek aynı sonucu verir.
export function calistirVarsayilan(komut, args, secenek) {
  if (process.platform === 'win32' && (komut === 'npm' || komut === 'npx')) {
    const cli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', komut + '-cli.js');
    if (fs.existsSync(cli)) return execFileSync(process.execPath, [cli, ...args], secenek);
    if (!/^(npm|npx)$/.test(komut) || args.some((a) => /[&|<>^"\r\n]/.test(String(a)))) throw new Error('npm komutu güvenli olmayan argüman içeriyor');
    return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', komut, ...args], secenek);
  }
  return execFileSync(komut, args, secenek);
}

export const ADIM_TIPLERI = ['kopyala', 'pip', 'npm', 'indir', 'mcp', 'komut', 'sablon', 'kural', 'kanca'];
export const DOGRULAMA_TIPLERI = ['dosya', 'komut', 'json', 'mcp', 'icerik'];
export const VARSAYILAN_KATALOG = path.join(os.homedir(), '.agents', 'agents-tr', 'proje-kur', 'katalog.json');
const DEPO_KATALOG = path.join(path.dirname(fileURLToPath(import.meta.url)), 'proje-kur', 'katalog.json');
const SABLON_KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'proje-kur', 'sablonlar');
const MCP_ZAMAN_ASIMI_MS = 20000;
const PLATFORM_LISTESI = ['zcode', 'antigravity', 'opencode', 'dsh'];
const KANCA_OLAYLARI = {
  zcode: ['SessionStart', 'UserPromptSubmit', 'Stop'],
  antigravity: ['SessionStart', 'PreInvocation', 'PostInvocation', 'Stop'],
  opencode: [],
  dsh: []
};

export function varsayilanKatalog() {
  return fs.existsSync(DEPO_KATALOG) ? DEPO_KATALOG : VARSAYILAN_KATALOG;
}

// Katalog tek kaynaktır: her kayıt ad, isteğe bağlı repo/kapsam/sınır, sıralı adımlar ve doğrulama taşır.
export function katalogOku(yol = varsayilanKatalog()) {
  let veri;
  try {
    veri = JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error('katalog okunamadı: ' + yol + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
  if (!veri || veri.surum !== 1 || !Array.isArray(veri.kayitlar)) throw new Error('katalog geçersiz: sürüm 1 ve kayitlar dizisi gerekli');
  const adlar = new Set();
  for (const kayit of veri.kayitlar) {
    if (!kayit || typeof kayit.ad !== 'string' || !kayit.ad.trim()) throw new Error('katalog kaydı adsız');
    const anaAd = kayit.ad.toLowerCase();
    if (adlar.has(anaAd)) throw new Error('katalogda yinelenen ad: ' + kayit.ad);
    adlar.add(anaAd);
    for (const takma of kayit.takmaAdlar || []) {
      const t = String(takma).toLowerCase();
      if (adlar.has(t)) throw new Error('katalogda takma ad çakışması: ' + takma);
      adlar.add(t);
    }
    if (!Array.isArray(kayit.adimlar) || !kayit.adimlar.length) throw new Error('katalog kaydı adımsız: ' + kayit.ad);
    for (const adim of kayit.adimlar) {
      if (!adim || !ADIM_TIPLERI.includes(adim.tip)) throw new Error('geçersiz adım: ' + kayit.ad + ' -> ' + JSON.stringify(adim));
      if (adim.tip === 'kopyala' && (typeof adim.repo !== 'string' || !adim.repo)) throw new Error('kopyala adımı repo ister: ' + kayit.ad);
      if (adim.tip === 'kopyala' && adim.yol !== undefined && !goreliYolGecerli(adim.yol)) throw new Error('kopyala adımı göreli yol ister: ' + kayit.ad);
      if (adim.tip === 'kopyala' && adim.haric !== undefined && (!Array.isArray(adim.haric) || adim.haric.some((h) => !goreliYolGecerli(h)))) throw new Error('kopyala adımı haric değerleri göreli olmalı: ' + kayit.ad);
      if (adim.tip === 'pip' && (typeof adim.spec !== 'string' || !adim.spec)) throw new Error('pip adımı spec ister: ' + kayit.ad);
      if (adim.tip === 'pip' && !/(==|@\d|https?:\/\/.*\d+\.\d+)/.test(adim.spec)) throw new Error('pip adımı sürümlü olmalı (==x.y.z ya da sürümlü URL): ' + kayit.ad);
      if (adim.tip === 'npm' && (typeof adim.spec !== 'string' || !adim.spec)) throw new Error('npm adımı spec ister: ' + kayit.ad);
      if (adim.tip === 'npm' && !/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+@\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/i.test(adim.spec)) throw new Error('npm adımı tam sürümlü ve güvenli olmalı (@x.y.z): ' + kayit.ad);
      if (adim.tip === 'indir' && (typeof adim.url !== 'string' || !adim.url || typeof adim.hedef !== 'string' || !adim.hedef)) throw new Error('indir adımı url ve hedef ister: ' + kayit.ad);
      if (adim.tip === 'indir' && !goreliYolGecerli(adim.hedef)) throw new Error('indir adımı göreli hedef ister: ' + kayit.ad);
      if (adim.tip === 'indir' && !/^[0-9a-f]{64}$/i.test(String(adim.sha256 || ''))) throw new Error('indir adımı 64 haneli sha256 ister: ' + kayit.ad);
      if (adim.tip === 'mcp' && (typeof adim.ad !== 'string' || !adim.ad || typeof adim.komut !== 'string' || !adim.komut)) throw new Error('mcp adımı ad ve komut ister: ' + kayit.ad);
      if (adim.tip === 'mcp' && adim.protokol !== undefined && !['legacy', '2026-07-28'].includes(adim.protokol)) throw new Error('mcp adımı protokol değeri legacy ya da 2026-07-28 olmalı: ' + kayit.ad);
      if (adim.tip === 'komut' && (!Array.isArray(adim.komut) || !adim.komut.length)) throw new Error('komut adımı komut dizisi ister: ' + kayit.ad);
      if (adim.tip === 'sablon' && (typeof adim.kaynak !== 'string' || !goreliYolGecerli(adim.kaynak))) throw new Error('sablon adımı göreli kaynak ister: ' + kayit.ad);
      if (adim.tip === 'sablon' && (typeof adim.hedef !== 'string' || !goreliYolGecerli(adim.hedef))) throw new Error('sablon adımı göreli hedef ister: ' + kayit.ad);
      if (adim.tip === 'kural' && (typeof adim.ad !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(adim.ad))) throw new Error('kural adımı geçerli ad ister: ' + kayit.ad);
      if (adim.tip === 'kural' && (typeof adim.kaynak !== 'string' || !goreliYolGecerli(adim.kaynak))) throw new Error('kural adımı göreli kaynak ister: ' + kayit.ad);
      if (adim.tip === 'kural' && adim.dosya !== undefined && !goreliYolGecerli(adim.dosya)) throw new Error('kural adımı dosya değeri göreli olmalı: ' + kayit.ad);
      if (adim.tip === 'kanca') {
        if (typeof adim.ad !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(adim.ad)) throw new Error('kanca adımı geçerli ad ister: ' + kayit.ad);
        if (typeof adim.betik !== 'string' || !goreliYolGecerli(adim.betik)) throw new Error('kanca adımı göreli betik yolu ister: ' + kayit.ad);
        if (!adim.olaylar || typeof adim.olaylar !== 'object' || Array.isArray(adim.olaylar) || !Object.keys(adim.olaylar).length) throw new Error('kanca adımı olaylar nesnesi ister: ' + kayit.ad);
        for (const [platformAdi, olaylar] of Object.entries(adim.olaylar)) {
          if (!PLATFORM_LISTESI.includes(platformAdi)) throw new Error('kanca adımı geçersiz platform içeriyor: ' + kayit.ad + ' -> ' + platformAdi);
          if (!Array.isArray(olaylar) || !olaylar.length) throw new Error('kanca adımı olay listesi boş olamaz: ' + kayit.ad + ' -> ' + platformAdi);
          for (const olay of olaylar) if (!KANCA_OLAYLARI[platformAdi].includes(olay)) throw new Error('kanca adımı geçersiz olay içeriyor: ' + kayit.ad + ' -> ' + platformAdi + ':' + olay);
        }
        if (adim.zamanAsimiMs !== undefined && (!Number.isInteger(adim.zamanAsimiMs) || adim.zamanAsimiMs <= 0)) throw new Error('kanca zamanAsimiMs pozitif tam sayı olmalı: ' + kayit.ad);
      }
      if (adim.cwd !== undefined && adim.cwd !== '{proje}' && !goreliYolGecerli(adim.cwd)) throw new Error('cwd göreli yol olmalı: ' + kayit.ad);
      if (adim.venv !== undefined && !goreliYolGecerli(adim.venv)) throw new Error('venv göreli yol olmalı: ' + kayit.ad);
    }
    for (const dogrula of kayit.dogrula || []) {
      if (!dogrula || !DOGRULAMA_TIPLERI.includes(dogrula.tip)) throw new Error('geçersiz doğrulama: ' + kayit.ad + ' -> ' + JSON.stringify(dogrula));
      if (dogrula.platform !== undefined && !PLATFORM_LISTESI.includes(dogrula.platform)) throw new Error('doğrulama platformu geçersiz: ' + kayit.ad + ' -> ' + dogrula.platform);
      if (dogrula.tip === 'mcp' && (typeof dogrula.ad !== 'string' || !dogrula.ad)) throw new Error('mcp doğrulaması ad ister: ' + kayit.ad);
      if ((dogrula.tip === 'dosya' || dogrula.tip === 'json') && (typeof dogrula.yol !== 'string' || !dogrula.yol)) throw new Error(dogrula.tip + ' doğrulaması yol ister: ' + kayit.ad);
      if (dogrula.tip === 'komut' && !Array.isArray(dogrula.komut)) throw new Error('komut doğrulaması komut dizisi ister: ' + kayit.ad);
      if (dogrula.tip === 'icerik' && (typeof dogrula.dosya !== 'string' || !dogrula.dosya || typeof dogrula.desen !== 'string' || !dogrula.desen)) throw new Error('icerik doğrulaması dosya ve desen ister: ' + kayit.ad);
    }
    for (const adim of kayit.adimlar) {
      if (adim.tip === 'mcp' && !(kayit.dogrula || []).some((d) => d.tip === 'mcp' && d.ad === adim.ad)) {
        throw new Error('mcp adımına karşılık mcp doğrulaması yok: ' + kayit.ad + ' -> ' + adim.ad);
      }
    }
    if (JSON.stringify(kayit).includes('@latest')) throw new Error('katalogda yüzen @latest yasak: ' + kayit.ad);
  }
  // Dışlananlar: kayıt değil, gerekçeli kapsam dışı listesi. Her satırın neden dışlandığı yazılı ve ad kayıtlarla çakışmaz.
  if (veri.dislananlar !== undefined) {
    if (!Array.isArray(veri.dislananlar)) throw new Error('katalog geçersiz: dislananlar dizisi olmalı');
    const gorulenRepo = new Set();
    for (const kayit of veri.dislananlar) {
      if (!kayit || typeof kayit.ad !== 'string' || !kayit.ad.trim()) throw new Error('katalog dışlananı adsız');
      if (typeof kayit.repo !== 'string' || !kayit.repo.trim()) throw new Error('katalog dışlananının reposu yok: ' + kayit.ad);
      if (typeof kayit.neden !== 'string' || !kayit.neden.trim()) throw new Error('katalog dışlananının nedeni yok: ' + kayit.ad);
      const anaAd = kayit.ad.toLowerCase();
      if (adlar.has(anaAd)) throw new Error('katalog dışlanan adı kayıtla çakışıyor: ' + kayit.ad);
      adlar.add(anaAd);
      const repoKoku = kayit.repo.trim().toLowerCase().replace(/\/+$/, '');
      if (gorulenRepo.has(repoKoku)) throw new Error('katalogda yinelenen dışlanan repo: ' + kayit.repo);
      gorulenRepo.add(repoKoku);
    }
  }
  return veri;
}

function repoKoku(metin) {
  let s = String(metin || '').trim().toLowerCase().replace(/\/+$/, '').replace(/\.git$/, '');
  const agac = s.indexOf('/tree/');
  if (agac > 0) s = s.slice(0, agac);
  const blob = s.indexOf('/blob/');
  if (blob > 0) s = s.slice(0, blob);
  return s;
}

export function kayitBul(katalog, adVeyaRepo) {
  const ham = String(adVeyaRepo || '').trim();
  const aranan = ham.toLowerCase().replace(/\/+$/, '');
  const kokAranan = repoKoku(ham);
  const eslesmeler = katalog.kayitlar.filter((kayit) => {
    if (kayit.ad.toLowerCase() === aranan) return true;
    if ((kayit.takmaAdlar || []).some((t) => String(t).toLowerCase() === aranan)) return true;
    return typeof kayit.repo === 'string' && repoKoku(kayit.repo) === kokAranan;
  });
  if (eslesmeler.length > 1) throw new Error('birden çok kayıt eşleşti: ' + ham);
  return eslesmeler[0] || null;
}

function kok(proje) {
  return path.resolve(proje);
}

function hedefYol(proje, goreli) {
  if (typeof goreli !== 'string' || !goreli.trim()) throw new Error('göreli yol gerekli');
  const kokDizin = path.resolve(proje);
  const hedef = path.resolve(kokDizin, goreli);
  const fark = path.relative(kokDizin, hedef);
  if (fark.startsWith('..') || path.isAbsolute(fark)) throw new Error('yol proje dizini dışında: ' + goreli);
  return hedef;
}

function goreliYolGecerli(yol) {
  if (typeof yol !== 'string' || !yol.trim() || path.isAbsolute(yol)) return false;
  return !yol.replace(/\\/g, '/').split('/').includes('..');
}

function jsonOku(yol) {
  if (!fs.existsSync(yol)) return null;
  try {
    return JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error('JSON çözülemedi: ' + yol + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
}

// Yapılandırma dosyasını geçici kopya üzerinden yazar; hedef kilitliyse kopyalama ile dener, özgün dosyayı önce silmez.
function jsonYaz(yol, veri) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  const gecici = yol + '.gecici-' + process.pid;
  fs.writeFileSync(gecici, JSON.stringify(veri, null, 2) + '\n', 'utf8');
  try {
    fs.renameSync(gecici, yol);
  } catch (e) {
    try {
      fs.copyFileSync(gecici, yol);
      fs.rmSync(gecici, { force: true });
    } catch {
      fs.rmSync(gecici, { force: true });
      throw e;
    }
  }
}

function platformAlgila({ proje, platform = '', zorunlu = true }) {
  const ham = String(platform || process.env.PROJE_KUR_PLATFORM || '').trim().toLowerCase();
  const esleme = { zcode: 'zcode', antigravity: 'antigravity', gemini: 'antigravity', opencode: 'opencode', dsh: 'dsh', deepseek: 'dsh' };
  if (esleme[ham]) return esleme[ham];
  if (process.env.ZCODE) return 'zcode';
  if (process.env.ANTIGRAVITY) return 'antigravity';
  if (process.env.OPENCODE) return 'opencode';
  if (process.env.DSH_HOME || process.env.DSH_WEB_URL) return 'dsh';
  if (fs.existsSync(path.join(proje, '.zcode'))) return 'zcode';
  if (fs.existsSync(path.join(proje, '.gemini'))) return 'antigravity';
  if (fs.existsSync(path.join(proje, 'opencode.jsonc')) || fs.existsSync(path.join(proje, 'opencode.json'))) return 'opencode';
  if (fs.existsSync(path.join(proje, '.dsh'))) return 'dsh';
  if (!zorunlu) return '';
  throw new Error('platform algılanamadı; --platform zcode|antigravity|opencode|dsh verin');
}

function platformMcpYolu(proje, platform) {
  if (platform === 'zcode') return path.join(proje, '.zcode', 'config.json');
  if (platform === 'antigravity') return path.join(proje, '.agents', 'mcp_config.json');
  if (platform === 'opencode') return path.join(proje, 'opencode.json');
  return '';
}

function mcpGirdisi(veri, platform, ad) {
  if (!veri || typeof veri !== 'object') return undefined;
  if (platform === 'antigravity') return veri.mcpServers && veri.mcpServers[ad];
  return veri.mcp && veri.mcp.servers && veri.mcp.servers[ad];
}

function mcpGirdiVarMi(proje, platform, ad) {
  const yol = platformMcpYolu(proje, platform);
  if (!yol || !fs.existsSync(yol)) return false;
  return Boolean(mcpGirdisi(jsonOku(yol), platform, ad));
}

function mcpSil(proje, platform, ad) {
  const yol = platformMcpYolu(proje, platform);
  if (!yol || !fs.existsSync(yol)) return;
  const veri = jsonOku(yol);
  if (!veri) return;
  if (platform === 'antigravity') {
    if (veri.mcpServers) delete veri.mcpServers[ad];
  } else if (veri.mcp && veri.mcp.servers) {
    delete veri.mcp.servers[ad];
  }
  jsonYaz(yol, veri);
}

function surumCikar(spec) {
  const m = String(spec).match(/(?:==|@)(\d[^,\s]*)/);
  return m ? m[1] : '';
}

function paketAdi(spec) {
  const metin = String(spec);
  if (metin.startsWith('@')) {
    const i = metin.indexOf('@', 1);
    return i > 0 ? metin.slice(0, i) : metin.split('[')[0];
  }
  return metin.split('[')[0].split('==')[0].split('@')[0];
}

function venvDizini(proje, venv) {
  return hedefYol(proje, venv || '.agents/araclar/venv');
}

function venvPython(proje, venv) {
  return process.platform === 'win32'
    ? path.join(venvDizini(proje, venv), 'Scripts', 'python.exe')
    : path.join(venvDizini(proje, venv), 'bin', 'python');
}

function venvKomut(proje, venv, ad) {
  if (path.isAbsolute(ad)) return ad;
  return process.platform === 'win32'
    ? path.join(venvDizini(proje, venv), 'Scripts', ad + (path.extname(ad) ? '' : '.exe'))
    : path.join(venvDizini(proje, venv), 'bin', ad);
}

function degistir(metin, baglam, venv) {
  return String(metin)
    .replaceAll('{proje}', baglam.proje)
    .replaceAll('{venv}', venvDizini(baglam.proje, venv));
}

function komutDizisi(adim, baglam) {
  const dizi = [...(adim.komut || [])];
  if (!dizi.length) throw new Error('komut boş');
  if (adim.venv && !path.isAbsolute(dizi[0])) dizi[0] = venvKomut(baglam.proje, adim.venv, dizi[0]);
  return dizi.map((parca) => degistir(parca, baglam, adim.venv));
}

function metinYaz(yol, metin) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  const gecici = yol + '.gecici-' + process.pid;
  fs.writeFileSync(gecici, metin, 'utf8');
  try {
    fs.renameSync(gecici, yol);
  } catch (e) {
    try {
      fs.copyFileSync(gecici, yol);
      fs.rmSync(gecici, { force: true });
    } catch {
      fs.rmSync(gecici, { force: true });
      throw e;
    }
  }
}

function sablonYolu(kaynak) {
  if (typeof kaynak !== 'string' || !goreliYolGecerli(kaynak)) throw new Error('şablon yolu göreli olmalı: ' + kaynak);
  const tam = path.resolve(SABLON_KOK, kaynak);
  const fark = path.relative(SABLON_KOK, tam);
  if (fark.startsWith('..') || path.isAbsolute(fark)) throw new Error('şablon yolu dışarı çıkıyor: ' + kaynak);
  return tam;
}

function kuralIsaretleri(ad) {
  return { bas: '<!-- agents-tr:kural:' + ad + ':start -->', son: '<!-- agents-tr:kural:' + ad + ':end -->' };
}

function kuralBlogu(ad, metin) {
  const { bas, son } = kuralIsaretleri(ad);
  return [bas, String(metin).replace(/\r\n/g, '\n').replace(/\s+$/, ''), son].join('\n');
}

// Yönetilen bloğu ekler ya da aynı adlı bloğu yerinde günceller; kullanıcının diğer içeriğine dokunmaz.
function kuralUygula(mevcut, ad, blok) {
  const { bas, son } = kuralIsaretleri(ad);
  const basIdx = mevcut.indexOf(bas);
  const sonIdx = mevcut.indexOf(son);
  if ((basIdx >= 0) !== (sonIdx >= 0)) throw new Error('kural: başlangıç ve bitiş işaretlerinden biri eksik: ' + ad);
  if (basIdx >= 0 && sonIdx < basIdx) throw new Error('kural: işaret sırası bozuk: ' + ad);
  if (basIdx >= 0) return mevcut.slice(0, basIdx) + blok + mevcut.slice(sonIdx + son.length);
  if (!mevcut.trim()) return blok + '\n';
  const ayir = mevcut.endsWith('\n\n') ? '' : mevcut.endsWith('\n') ? '\n' : '\n\n';
  return mevcut + ayir + blok + '\n';
}

function kuralSil(mevcut, ad) {
  const { bas, son } = kuralIsaretleri(ad);
  const basIdx = mevcut.indexOf(bas);
  const sonIdx = mevcut.indexOf(son);
  if (basIdx < 0 || sonIdx < basIdx) return { metin: mevcut, var: false };
  const once = mevcut.slice(0, basIdx).replace(/\s+$/, '');
  const sonra = mevcut.slice(sonIdx + son.length).replace(/^\s+/, '');
  const metin = once && sonra ? once + '\n\n' + sonra + '\n' : once || sonra ? (once || sonra) + '\n' : '';
  return { metin, var: true };
}

function kayitBirlestir(eski, yeni, anahtar) {
  const harita = new Map();
  for (const oge of [...(Array.isArray(eski) ? eski : []), ...(Array.isArray(yeni) ? yeni : [])]) {
    if (!oge || typeof oge !== 'object') continue;
    harita.set(anahtar(oge), oge);
  }
  return [...harita.values()];
}

function kancaArgumanlari(adim, baglam, platform) {
  return [path.join(baglam.proje, adim.betik), '--ad', adim.ad, '--platform', platform];
}

function zcodeKancaMi(kanca, ad) {
  return Boolean(kanca && Array.isArray(kanca.args) && kanca.args.some((a, i) => a === '--ad' && kanca.args[i + 1] === ad));
}

function zcodeKancaYaz(veri, adim, baglam, ekle) {
  const hooks = veri.hooks && typeof veri.hooks === 'object' && !Array.isArray(veri.hooks) ? veri.hooks : {};
  const olaylar = hooks.events && typeof hooks.events === 'object' && !Array.isArray(hooks.events) ? hooks.events : {};
  const eklenecek = ekle ? adim.olaylar.zcode || [] : [];
  const olayAdlari = new Set([...Object.keys(olaylar), ...eklenecek]);
  for (const olay of olayAdlari) {
    if (!Array.isArray(olaylar[olay])) continue;
    olaylar[olay] = olaylar[olay]
      .map((grup) => {
        if (!grup || typeof grup !== 'object' || !Array.isArray(grup.hooks)) return grup;
        const kalan = grup.hooks.filter((kanca) => !zcodeKancaMi(kanca, adim.ad));
        return kalan.length ? { ...grup, hooks: kalan } : null;
      })
      .filter(Boolean);
    if (!olaylar[olay].length) delete olaylar[olay];
  }
  if (ekle) {
    hooks.enabled = true;
    for (const olay of eklenecek) {
      const kanca = {
        type: 'process',
        command: process.execPath,
        args: kancaArgumanlari(adim, baglam, 'zcode'),
        timeoutMs: adim.zamanAsimiMs || 5000,
        statusMessage: (adim.ad === 'obsidian-hafiza' ? 'Obsidian hafızası' : adim.ad) + (olay === 'SessionStart' ? ' yükleniyor…' : ' hatırlatılıyor…')
      };
      const grup = { hooks: [kanca] };
      if (olay === 'SessionStart') grup.matcher = 'startup|resume|fork|clear|compact';
      olaylar[olay] = [...(Array.isArray(olaylar[olay]) ? olaylar[olay] : []), grup];
    }
  }
  if (Object.keys(olaylar).length) hooks.events = olaylar;
  else {
    delete hooks.events;
    if (!ekle) delete hooks.enabled;
  }
  if (Object.keys(hooks).length) veri.hooks = hooks;
  else delete veri.hooks;
  return veri;
}

function antigravityKomutu(adim, baglam, platform) {
  const betik = path.join(baglam.proje, adim.betik);
  const tirnak = (metin) => {
    let s = String(metin).replace(/"/g, '\\"');
    if (process.platform === 'win32') s = s.replace(/%/g, '%%');
    else s = s.replace(/[$`]/g, '\\$&');
    return '"' + s + '"';
  };
  return tirnak(process.execPath) + ' ' + tirnak(betik) + ' --ad ' + adim.ad + ' --platform ' + platform;
}

function antigravityKancaYaz(veri, adim, baglam, ekle) {
  if (!ekle) {
    delete veri[adim.ad];
    return veri;
  }
  const zaman = Math.max(1, Math.ceil((adim.zamanAsimiMs || 5000) / 1000));
  const olaylar = {};
  for (const olay of adim.olaylar.antigravity || []) {
    olaylar[olay] = [{ type: 'command', command: antigravityKomutu(adim, baglam, 'antigravity'), timeout: zaman }];
  }
  veri[adim.ad] = olaylar;
  return veri;
}

function kancaAyarYolu(proje, platform) {
  if (platform === 'zcode') return path.join(proje, '.zcode', 'config.json');
  if (platform === 'antigravity') return path.join(proje, '.agents', 'hooks.json');
  return '';
}

function kancaVarMi(proje, platform, ad) {
  const yol = kancaAyarYolu(proje, platform);
  if (!yol || !fs.existsSync(yol)) return false;
  const veri = jsonOku(yol);
  if (!veri || typeof veri !== 'object') return false;
  if (platform === 'antigravity') return Boolean(veri[ad] && typeof veri[ad] === 'object' && Object.keys(veri[ad]).length);
  const olaylar = veri.hooks && veri.hooks.events && typeof veri.hooks.events === 'object' ? veri.hooks.events : {};
  return Object.values(olaylar).some((gruplar) => Array.isArray(gruplar) && gruplar.some((grup) => grup && Array.isArray(grup.hooks) && grup.hooks.some((kanca) => zcodeKancaMi(kanca, ad))));
}

function kancaSil(proje, platform, ad) {
  const yol = kancaAyarYolu(proje, platform);
  if (!yol || !fs.existsSync(yol)) return false;
  const veri = jsonOku(yol);
  if (!veri || typeof veri !== 'object') return false;
  if (platform === 'antigravity') {
    if (!(ad in veri)) return false;
    delete veri[ad];
    jsonYaz(yol, veri);
    return true;
  }
  const olaylar = veri.hooks && typeof veri.hooks.events === 'object' && !Array.isArray(veri.hooks.events) ? veri.hooks.events : {};
  if (!Object.values(olaylar).some((gruplar) => Array.isArray(gruplar) && gruplar.some((grup) => grup && Array.isArray(grup.hooks) && grup.hooks.some((kanca) => zcodeKancaMi(kanca, ad))))) return false;
  const sahte = { ad, olaylar: {} };
  zcodeKancaYaz(veri, sahte, { proje }, false);
  jsonYaz(yol, veri);
  return true;
}

function adimSablon(adim, baglam) {
  const kaynakYol = sablonYolu(adim.kaynak);
  if (!fs.existsSync(kaynakYol) || !fs.statSync(kaynakYol).isFile()) throw new Error('sablon: kaynak bulunamadı: ' + adim.kaynak);
  const hedef = hedefYol(baglam.proje, adim.hedef);
  const veri = fs.readFileSync(kaynakYol);
  const ozet = createHash('sha256').update(veri).digest('hex');
  if (fs.existsSync(hedef)) {
    const mevcut = fs.readFileSync(hedef);
    if (!mevcut.equals(veri) && !baglam.zorla) throw new Error('sablon: hedef zaten var ve farklı, üzerine yazılmadı: ' + adim.hedef);
  }
  if (!baglam.kuruCalisma) {
    const ayni = fs.existsSync(hedef) && fs.readFileSync(hedef).equals(veri);
    if (!ayni) {
      fs.mkdirSync(path.dirname(hedef), { recursive: true });
      const gecici = hedef + '.gecici-' + process.pid;
      fs.writeFileSync(gecici, veri);
      try {
        fs.renameSync(gecici, hedef);
      } catch (e) {
        try {
          fs.copyFileSync(gecici, hedef);
          fs.rmSync(gecici, { force: true });
        } catch {
          fs.rmSync(gecici, { force: true });
          throw e;
        }
      }
    }
  }
  baglam.dosyalar.push({ kaynak: adim.kaynak, hedef: adim.hedef, sha256: ozet });
  baglam.yollar.push(adim.hedef);
  return { hedef: adim.hedef };
}

function adimKural(adim, baglam) {
  const kaynakYol = sablonYolu(adim.kaynak);
  if (!fs.existsSync(kaynakYol) || !fs.statSync(kaynakYol).isFile()) throw new Error('kural: şablon bulunamadı: ' + adim.kaynak);
  const dosya = adim.dosya || 'AGENTS.md';
  const hedef = hedefYol(baglam.proje, dosya);
  const mevcut = fs.existsSync(hedef) ? fs.readFileSync(hedef, 'utf8') : '';
  const yeni = kuralUygula(mevcut, adim.ad, kuralBlogu(adim.ad, fs.readFileSync(kaynakYol, 'utf8')));
  if (!baglam.kuruCalisma && yeni !== mevcut) metinYaz(hedef, yeni);
  baglam.kurallar.push({ ad: adim.ad, dosya });
  return { ad: adim.ad, dosya };
}

function adimKanca(adim, baglam) {
  if (!(adim.olaylar[baglam.platform] || []).length) {
    baglam.atlananlar.push({ tip: 'kanca', ad: adim.ad, platform: baglam.platform, neden: 'platform-desteklemiyor' });
    return { atlandi: 'platform kancayı desteklemiyor: ' + baglam.platform };
  }
  const betik = hedefYol(baglam.proje, adim.betik);
  if (!fs.existsSync(betik)) throw new Error('kanca: betik bulunamadı: ' + adim.betik);
  const yol = kancaAyarYolu(baglam.proje, baglam.platform);
  const veri = jsonOku(yol) || {};
  if (baglam.platform === 'zcode') zcodeKancaYaz(veri, adim, baglam, true);
  else if (baglam.platform === 'antigravity') antigravityKancaYaz(veri, adim, baglam, true);
  if (!baglam.kuruCalisma) jsonYaz(yol, veri);
  baglam.kancalar.push({ platform: baglam.platform, ad: adim.ad, dosya: path.relative(baglam.proje, yol).split(path.sep).join('/'), olaylar: [...adim.olaylar[baglam.platform]] });
  return { ad: adim.ad, platform: baglam.platform };
}

function adimKopyala(adim, baglam) {
  const gecici = klonla(adim.repo);
  try {
    let kaynak;
    if (adim.yol) {
      kaynak = hedefYol(gecici, adim.yol);
      if (!beceriDiziniMi(kaynak)) throw new Error('kopyala: SKILL.md yok: ' + adim.yol);
    } else if (adim.beceri) {
      kaynak = beceriBul(gecici, adim.beceri);
      if (!kaynak) throw new Error('kopyala: beceri bulunamadı: ' + adim.beceri);
    } else if (beceriDiziniMi(gecici)) {
      kaynak = gecici;
    } else {
      const bulunan = beceriDizinleri(gecici);
      if (bulunan.length !== 1) throw new Error('kopyala: yol ya da beceri belirtilmeli (' + adim.repo + ')');
      kaynak = bulunan[0];
    }
    const beceri = adim.beceri || path.basename(kaynak);
    const tasinan = [];
    const atlanan = [];
    beceriKopyala({
      kaynakDizin: kaynak,
      beceri,
      hedefKok: path.join(baglam.proje, '.agents'),
      sahip: baglam.sahip,
      paket: baglam.ad,
      tasinan,
      atlanan,
      kuruCalisma: baglam.kuruCalisma,
      haric: adim.haric || [],
      zorla: baglam.zorla,
      ozetler: baglam.ozetler || (baglam.ozetler = {})
    });
    if (atlanan.length) throw new Error('kopyala atlandı: ' + JSON.stringify(atlanan));
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: gecici, encoding: 'utf8' }).trim();
    baglam.beceriler.push(beceri);
    baglam.surumler.push(commit);
    baglam.yollar.push('git:' + adim.repo);
    return { beceri, commit };
  } finally {
    fs.rmSync(gecici, { recursive: true, force: true });
  }
}

function adimPip(adim, baglam) {
  const venv = adim.venv || '.agents/araclar/venv';
  const dizin = venvDizini(baglam.proje, venv);
  if (!fs.existsSync(dizin)) baglam.calistir(baglam.uv, ['venv', dizin], { cwd: baglam.proje });
  try {
    baglam.calistir(baglam.uv, ['pip', 'install', '--python', venvPython(baglam.proje, venv), adim.spec], { cwd: baglam.proje });
  } catch (e) {
    if (!e || e.code !== 'ENOENT') throw e;
    baglam.calistir(baglam.python, ['-m', 'venv', dizin], { cwd: baglam.proje });
    baglam.calistir(venvPython(baglam.proje, venv), ['-m', 'pip', 'install', adim.spec], { cwd: baglam.proje });
  }
  const surum = adim.surum || surumCikar(adim.spec);
  const paket = adim.paket || paketAdi(adim.spec);
  baglam.surumler.push(surum);
  baglam.yollar.push(venv);
  baglam.pipPaketleri.push({ paket, venv });
  return { paket, surum, venv };
}

function adimNpm(adim, baglam) {
  if (!fs.existsSync(path.join(baglam.proje, 'package.json'))) throw new Error('npm: package.json yok: ' + baglam.proje);
  baglam.calistir(baglam.npm, ['install', '--save-exact', adim.spec], { cwd: baglam.proje });
  const paket = paketAdi(adim.spec);
  const surum = surumCikar(adim.spec);
  baglam.surumler.push(surum);
  baglam.yollar.push('package.json');
  baglam.npmPaketleri.push(paket);
  return { paket, surum };
}

async function adimIndir(adim, baglam) {
  const hedef = hedefYol(baglam.proje, adim.hedef);
  const kok = path.resolve(baglam.proje);
  let guncel = kok;
  for (const parca of path.relative(kok, hedef).split(path.sep).filter(Boolean)) {
    guncel = path.join(guncel, parca);
    try {
      const st = fs.lstatSync(guncel);
      if (st.isSymbolicLink()) throw new Error('indir: hedef yol sembolik bağlantı içeriyor: ' + path.relative(kok, guncel));
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  const yanit = await fetch(adim.url, { signal: AbortSignal.timeout(30000) });
  if (!yanit.ok) throw new Error('indir: HTTP ' + yanit.status + ' (' + adim.url + ')');
  const veri = Buffer.from(await yanit.arrayBuffer());
  if (veri.length > 50 * 1024 * 1024) throw new Error('indir: yanıt boyutu sınırı aşıyor: ' + adim.hedef);
  if (adim.sha256) {
    const ozet = createHash('sha256').update(veri).digest('hex');
    if (ozet !== adim.sha256) throw new Error('indir: sha256 uyuşmuyor: ' + adim.hedef);
  }
  const gecici = hedef + '.gecici-' + process.pid;
  fs.writeFileSync(gecici, veri);
  try {
    fs.renameSync(gecici, hedef);
  } catch (e) {
    fs.rmSync(gecici, { force: true });
    throw e;
  }
  baglam.yollar.push(adim.hedef);
  baglam.indirilenler.push(adim.hedef);
  return { yol: adim.hedef };
}

function adimMcp(adim, baglam) {
  if (baglam.platform === 'dsh') return { atlandi: 'DSH proje MCP desteklemiyor' };
  const komut = adim.venv ? venvKomut(baglam.proje, adim.venv, adim.komut) : (path.isAbsolute(adim.komut) ? adim.komut : '');
  if (!komut) throw new Error('mcp: komut venv ya da mutlak yol olmalı: ' + adim.komut);
  if (!fs.existsSync(komut)) throw new Error('mcp: komut bulunamadı: ' + komut);
  const yol = platformMcpYolu(baglam.proje, baglam.platform);
  if (!yol) return { atlandi: 'bu platformda proje MCP yolu yok' };
  if (baglam.platform === 'opencode' && fs.existsSync(path.join(baglam.proje, 'opencode.jsonc'))) {
    throw new Error('opencode.jsonc yorumları korunamaz; mcp girdisini elle ekle');
  }
  const veri = jsonOku(yol) || {};
  const args = adim.args || [];
  let girdi;
  if (baglam.platform === 'opencode') {
    // OpenCode yerel MCP girdisi: command dizisi, environment anahtarı, açık protocol ve enabled zorunlu.
    const protokol = adim.protokol || 'legacy';
    if (!['legacy', '2026-07-28'].includes(protokol)) throw new Error('mcp: protokol legacy ya da 2026-07-28 olmalı: ' + adim.protokol);
    girdi = { type: 'local', command: [komut, ...args], enabled: true, protocol: protokol };
    if (adim.env) girdi.environment = adim.env;
  } else if (baglam.platform === 'zcode') {
    // ZCode katı şeması: type, enabled ve üst düzey args zorunlu.
    girdi = { type: 'stdio', command: komut, args, enabled: true };
    if (adim.env) girdi.env = adim.env;
  } else {
    girdi = { command: komut, args };
    if (adim.env) girdi.env = adim.env;
  }
  if (adim.cwd) girdi.cwd = adim.cwd === '{proje}' ? baglam.proje : hedefYol(baglam.proje, adim.cwd);
  if (baglam.platform === 'antigravity') {
    veri.mcpServers = veri.mcpServers && typeof veri.mcpServers === 'object' ? veri.mcpServers : {};
    veri.mcpServers[adim.ad] = girdi;
  } else {
    veri.mcp = veri.mcp && typeof veri.mcp === 'object' ? veri.mcp : {};
    veri.mcp.servers = veri.mcp.servers && typeof veri.mcp.servers === 'object' ? veri.mcp.servers : {};
    veri.mcp.servers[adim.ad] = girdi;
  }
  jsonYaz(yol, veri);
  baglam.mcp.push({ ad: adim.ad, platform: baglam.platform });
  return { ad: adim.ad, komut };
}

function adimKomut(adim, baglam) {
  const dizi = komutDizisi(adim, baglam);
  baglam.calistir(dizi[0], dizi.slice(1), { cwd: adim.cwd ? hedefYol(baglam.proje, adim.cwd) : baglam.proje });
  return {};
}

function dogrulaDosya(adim, baglam) {
  const yol = hedefYol(baglam.proje, adim.yol);
  if (!fs.existsSync(yol)) throw new Error('dosya yok: ' + adim.yol);
  return { yol: adim.yol };
}

function dogrulaKomut(adim, baglam) {
  const dizi = komutDizisi(adim, baglam);
  const cikti = baglam.calistir(dizi[0], dizi.slice(1), { cwd: adim.cwd ? hedefYol(baglam.proje, adim.cwd) : baglam.proje });
  if (adim.ciktiDeseni && !new RegExp(adim.ciktiDeseni).test(String(cikti ?? ''))) {
    throw new Error('komut doğrulama çıktısı desenle uyuşmuyor: ' + adim.ciktiDeseni);
  }
  return { komut: dizi.join(' ') };
}

function noktaDeger(veri, yol) {
  return String(yol).split('.').reduce((gecerli, parca) => (gecerli && typeof gecerli === 'object' ? gecerli[parca] : undefined), veri);
}

function dogrulaJson(adim, baglam) {
  const yol = adim.dosya ? hedefYol(baglam.proje, adim.dosya) : platformMcpYolu(baglam.proje, baglam.platform);
  if (!yol) throw new Error('json doğrulaması için dosya yok');
  const veri = jsonOku(yol);
  const deger = noktaDeger(veri, adim.yol);
  if (deger === undefined) throw new Error('json alanı yok: ' + adim.yol + ' (' + yol + ')');
  if (adim.beklenen !== undefined && deger !== adim.beklenen) throw new Error('json alanı beklenenden farklı: ' + adim.yol);
  return { deger };
}

function dogrulaIcerik(adim, baglam) {
  const yol = hedefYol(baglam.proje, adim.dosya);
  if (!fs.existsSync(yol)) throw new Error('içerik: dosya yok: ' + adim.dosya);
  const metin = fs.readFileSync(yol, 'utf8');
  if (!new RegExp(adim.desen).test(metin)) throw new Error('içerik: desen bulunamadı: ' + adim.desen);
  return { dosya: adim.dosya };
}

function mcpDene({ komut, args = [], cwd, env = {} }) {
  return new Promise((cozum, red) => {
    let cocuk;
    try {
      cocuk = spawn(komut, args, { cwd, env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    } catch (e) {
      red(e);
      return;
    }
    let tampon = '';
    let hataMetni = '';
    let bitti = false;
    let zaman;
    const bitir = (hata, deger) => {
      if (bitti) return;
      bitti = true;
      if (zaman) clearTimeout(zaman);
      try { cocuk.kill(); } catch { /* süreç kapanmış olabilir */ }
      if (hata) red(hata);
      else cozum(deger);
    };
    const gonder = (nesne) => { try { cocuk.stdin.write(JSON.stringify(nesne) + '\n'); } catch { /* kapanmış olabilir */ } };
    zaman = setTimeout(() => bitir(new Error('MCP zaman aşımı')), MCP_ZAMAN_ASIMI_MS);
    cocuk.on('error', (e) => bitir(e));
    cocuk.on('close', () => { if (!bitti) bitir(new Error('MCP süreç yanıt vermeden kapandı: ' + hataMetni.slice(0, 300))); });
    cocuk.stderr.on('data', (d) => { hataMetni = (hataMetni + d).slice(-1000); });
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
          if (m.error) { bitir(new Error('MCP initialize: ' + JSON.stringify(m.error).slice(0, 300))); return; }
          gonder({ jsonrpc: '2.0', method: 'notifications/initialized' });
          gonder({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
        } else if (m.id === 2) {
          if (m.error) { bitir(new Error('MCP tools/list: ' + JSON.stringify(m.error).slice(0, 300))); return; }
          const araclar = m.result && Array.isArray(m.result.tools) ? m.result.tools.length : 0;
          bitir(null, { araclar });
        }
      }
    });
    gonder({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'proje-kur', version: '1' } } });
  });
}

async function dogrulaMcp(adim, baglam) {
  const komut = adim.venv ? venvKomut(baglam.proje, adim.venv, adim.komut) : adim.komut;
  if (!komut) throw new Error('mcp doğrulaması komut ister');
  return mcpDene({ komut, args: adim.args || [], cwd: baglam.proje, env: adim.env || {} });
}

export function planCikar(kayit, { proje, platform = '' } = {}) {
  const p = platformAlgila({ proje: kok(proje || '.'), platform });
  const plan = [];
  for (const adim of kayit.adimlar) {
    if (adim.tip === 'kopyala') plan.push({ tip: 'kopyala', kaynak: adim.repo, hedef: path.join(proje || '.', '.agents', 'skills', adim.beceri || '(beceri adı)') });
    else if (adim.tip === 'pip') plan.push({ tip: 'pip', spec: adim.spec, hedef: venvDizini(proje || '.', adim.venv) });
    else if (adim.tip === 'npm') plan.push({ tip: 'npm', spec: adim.spec, hedef: path.join(proje || '.', 'package.json') });
    else if (adim.tip === 'indir') plan.push({ tip: 'indir', kaynak: adim.url, hedef: adim.hedef });
    else if (adim.tip === 'mcp') plan.push({ tip: 'mcp', ad: adim.ad, platform: p, hedef: platformMcpYolu(proje || '.', p) });
    else if (adim.tip === 'sablon') plan.push({ tip: 'sablon', kaynak: adim.kaynak, hedef: adim.hedef });
    else if (adim.tip === 'kural') plan.push({ tip: 'kural', ad: adim.ad, dosya: adim.dosya || 'AGENTS.md', kaynak: adim.kaynak });
    else if (adim.tip === 'kanca') plan.push({ tip: 'kanca', ad: adim.ad, platform: p, olaylar: (adim.olaylar || {})[p] || [] });
    else plan.push({ tip: adim.tip, komut: adim.komut });
  }
  return { ad: kayit.ad, platform: p, adimlar: plan, dogrula: kayit.dogrula || [] };
}

export async function kur({ kayit, proje, platform = '', kuruCalisma = false, guncelle = false, zorla = false, calistir = calistirVarsayilan, uv = 'uv', npm = 'npm', python = process.platform === 'win32' ? 'python' : 'python3' }) {
  if (!kayit) throw new Error('kayıt yok');
  const hedefProje = kok(proje || depoKoku());
  if (!fs.existsSync(hedefProje)) throw new Error('proje dizini yok: ' + hedefProje);
  const p = platformAlgila({ proje: hedefProje, platform });
  const hedefKok = path.join(hedefProje, '.agents');
  const manifest = manifestOku(hedefKok);
  const mevcut = manifest.paketler[kayit.ad];
  if (mevcut && manifestKayitTuru(mevcut) === 'skills-yukle') throw new Error('bu ad skills-yukle paketine ait; farklı ad kullan: ' + kayit.ad);
  if (mevcut && !guncelle && !zorla && !kuruCalisma) {
    return { ad: kayit.ad, durum: 'zaten-yuklu', hedef: hedefKok, platform: p, onceki: mevcut };
  }
  const baglam = {
    ad: kayit.ad,
    proje: hedefProje,
    platform: p,
    kuruCalisma,
    zorla: zorla || guncelle,
    calistir,
    uv,
    npm,
    python,
    sahip: sahipler(manifest),
    beceriler: [],
    surumler: [],
    yollar: [],
    pipPaketleri: [],
    npmPaketleri: [],
    mcp: [],
    indirilenler: [],
    dosyalar: [],
    kurallar: [],
    kancalar: [],
    atlananlar: [],
    geriAlinamaz: [],
    ozetler: {}
  };
  if (kuruCalisma) return { ...planCikar(kayit, { proje: hedefProje, platform: p }), durum: 'plan', hedef: hedefKok };
  const kayitYaz = (durumMetni) => {
    manifest.paketler[kayit.ad] = {
      ...(manifest.paketler[kayit.ad] || {}),
      tur: 'proje-kur',
      kaynak: kayit.repo || '',
      tarih: new Date().toISOString(),
      durum: durumMetni,
      beceriler: [...new Set([...((manifest.paketler[kayit.ad] || {}).beceriler || []), ...baglam.beceriler])].sort(),
      mcp: [...(((manifest.paketler[kayit.ad] || {}).mcp) || []), ...baglam.mcp],
      pipPaketleri: [...(((manifest.paketler[kayit.ad] || {}).pipPaketleri) || []), ...baglam.pipPaketleri],
      npmPaketleri: [...new Set([...(((manifest.paketler[kayit.ad] || {}).npmPaketleri) || []), ...baglam.npmPaketleri])],
      indirilenler: [...new Set([...(((manifest.paketler[kayit.ad] || {}).indirilenler) || []), ...baglam.indirilenler])],
      dosyalar: [...(((manifest.paketler[kayit.ad] || {}).dosyalar) || []), ...baglam.dosyalar],
      kurallar: [...(((manifest.paketler[kayit.ad] || {}).kurallar) || []), ...baglam.kurallar],
      kancalar: [...(((manifest.paketler[kayit.ad] || {}).kancalar) || []), ...baglam.kancalar],
      atlananlar: [...(((manifest.paketler[kayit.ad] || {}).atlananlar) || []), ...baglam.atlananlar],
      geriAlinamaz: baglam.geriAlinamaz,
      ozetler: { ...(((manifest.paketler[kayit.ad] || {}).ozetler) || {}), ...baglam.ozetler }
    };
    manifestYaz(hedefKok, manifest);
  };
  // Niyet kaydı: adım ortasında çökülürse kalıntı kayıtsız kalmaz, kaldir bulabilir.
  kayitYaz('kuruluyor');
  try {
    for (const adim of kayit.adimlar) {
      if (adim.tip === 'kopyala') adimKopyala(adim, baglam);
      else if (adim.tip === 'pip') adimPip(adim, baglam);
      else if (adim.tip === 'npm') adimNpm(adim, baglam);
      else if (adim.tip === 'indir') await adimIndir(adim, baglam);
      else if (adim.tip === 'mcp') adimMcp(adim, baglam);
      else if (adim.tip === 'komut') { const r = adimKomut(adim, baglam); baglam.geriAlinamaz.push('komut: ' + (Array.isArray(adim.komut) ? adim.komut.join(' ') : String(adim.komut || ''))); }
      else if (adim.tip === 'sablon') adimSablon(adim, baglam);
      else if (adim.tip === 'kural') adimKural(adim, baglam);
      else if (adim.tip === 'kanca') adimKanca(adim, baglam);
      else throw new Error('bilinmeyen adım: ' + adim.tip);
    }
  } catch (e) {
    kayitYaz('yarim');
    throw e;
  }
  const dogrulama = [];
  let hata = null;
  for (const adim of kayit.dogrula || []) {
    if (adim.platform && adim.platform !== p) { dogrulama.push({ tip: adim.tip, sonuc: 'atlandi', mesaj: 'platform: ' + adim.platform }); continue; }
    try {
      if (adim.tip === 'mcp') await dogrulaMcp(adim, baglam);
      else if (adim.tip === 'dosya') dogrulaDosya(adim, baglam);
      else if (adim.tip === 'komut') dogrulaKomut(adim, baglam);
      else if (adim.tip === 'json') dogrulaJson(adim, baglam);
      else if (adim.tip === 'icerik') dogrulaIcerik(adim, baglam);
      else throw new Error('bilinmeyen doğrulama: ' + adim.tip);
      dogrulama.push({ tip: adim.tip, sonuc: 'ok' });
    } catch (e) {
      hata = e;
      dogrulama.push({ tip: adim.tip, sonuc: 'hata', mesaj: e instanceof Error ? e.message : String(e) });
      break;
    }
  }
  const onceki = manifest.paketler[kayit.ad] || {};
  const surumler = [...new Set([...(onceki.surum ? [onceki.surum] : []), ...baglam.surumler])].filter(Boolean);
  const yollar = [...new Set([...(onceki.yol ? [onceki.yol] : []), ...baglam.yollar])].filter(Boolean);
  manifest.paketler[kayit.ad] = {
    ...onceki,
    tur: 'proje-kur',
    kaynak: kayit.repo || onceki.kaynak || '',
    surum: surumler.join(', '),
    yol: yollar.join(', '),
    dogrulama: (kayit.dogrula || []).map((d) => d.tip).join(', '),
    tarih: new Date().toISOString(),
    durum: hata ? 'dogrulama-hatasi' : 'ok',
    beceriler: [...new Set([...(onceki.beceriler || []), ...baglam.beceriler])].sort(),
    mcp: [...(onceki.mcp || []), ...baglam.mcp],
    pipPaketleri: [...(onceki.pipPaketleri || []), ...baglam.pipPaketleri],
    npmPaketleri: [...new Set([...(onceki.npmPaketleri || []), ...baglam.npmPaketleri])],
    indirilenler: [...new Set([...(onceki.indirilenler || []), ...baglam.indirilenler])],
    dosyalar: kayitBirlestir(onceki.dosyalar, baglam.dosyalar, (d) => d.hedef),
    kurallar: kayitBirlestir(onceki.kurallar, baglam.kurallar, (k) => (k.dosya || 'AGENTS.md') + '|' + k.ad),
    kancalar: kayitBirlestir(onceki.kancalar, baglam.kancalar, (k) => (k.platform || p) + '|' + k.ad),
    atlananlar: kayitBirlestir(onceki.atlananlar, baglam.atlananlar, (a) => JSON.stringify(a)),
    geriAlinamaz: baglam.geriAlinamaz,
    ozetler: { ...(onceki.ozetler || {}), ...baglam.ozetler }
  };
  manifestYaz(hedefKok, manifest);
  if (hata) throw new Error(kayit.ad + ' doğrulama başarısız: ' + (hata instanceof Error ? hata.message : String(hata)));
  return { ad: kayit.ad, durum: 'kuruldu', hedef: hedefKok, platform: p, beceriler: baglam.beceriler, surumler, mcp: baglam.mcp, dosyalar: baglam.dosyalar, kurallar: baglam.kurallar, kancalar: baglam.kancalar, atlananlar: baglam.atlananlar, dogrulama };
}

function dosyaButunlukDurumu(yol, beklenen) {
  let st;
  try {
    st = fs.lstatSync(yol);
  } catch {
    return 'eksik';
  }
  if (st.isSymbolicLink() || !st.isFile()) return 'gecersiz';
  try {
    if (!beklenen) return '';
    const ozet = createHash('sha256').update(fs.readFileSync(yol)).digest('hex');
    return ozet === beklenen ? '' : 'degisen';
  } catch {
    return 'okunamadi';
  }
}

export function durum({ proje, platform = '' }) {
  const hedefProje = kok(proje || depoKoku());
  const hedefKok = path.join(hedefProje, '.agents');
  const p = platformAlgila({ proje: hedefProje, platform });
  const manifest = manifestOku(hedefKok);
  return Object.entries(manifest.paketler).map(([ad, kayit]) => {
    const eksik = [];
    const degisen = [];
    for (const beceri of kayit.beceriler || []) if (!fs.existsSync(path.join(hedefKok, 'skills', beceri, 'SKILL.md'))) eksik.push('skills/' + beceri);
    for (const m of kayit.mcp || []) if (m.platform === p && !mcpGirdiVarMi(hedefProje, p, m.ad)) eksik.push('mcp/' + m.ad);
    for (const pk of kayit.pipPaketleri || []) if (!fs.existsSync(venvPython(hedefProje, pk.venv))) eksik.push('venv/' + pk.venv);
    for (const paket of kayit.npmPaketleri || []) {
      let varMi = false;
      try {
        const pj = jsonOku(path.join(hedefProje, 'package.json'));
        varMi = !!(pj && ((pj.dependencies || {})[paket] || (pj.devDependencies || {})[paket]));
      } catch { varMi = false; }
      if (!varMi) eksik.push('npm/' + paket);
    }
    for (const yol of kayit.indirilenler || []) if (!fs.existsSync(hedefYol(hedefProje, yol))) eksik.push('indir/' + yol);
    for (const dosya of kayit.dosyalar || []) {
      const sonuc = dosyaButunlukDurumu(hedefYol(hedefProje, dosya.hedef), dosya.sha256);
      if (sonuc === 'eksik') eksik.push('dosya/' + dosya.hedef);
      else if (sonuc === 'degisen') degisen.push('dosya:' + dosya.hedef);
      else if (sonuc) eksik.push('dosya/' + dosya.hedef + ' (' + sonuc + ')');
    }
    for (const kural of kayit.kurallar || []) {
      const yol = hedefYol(hedefProje, kural.dosya || 'AGENTS.md');
      const { bas, son } = kuralIsaretleri(kural.ad);
      if (!fs.existsSync(yol) || !fs.readFileSync(yol, 'utf8').includes(bas) || !fs.readFileSync(yol, 'utf8').includes(son)) eksik.push('kural/' + kural.ad);
    }
    for (const kanca of kayit.kancalar || []) if ((kanca.platform || p) === p && !kancaVarMi(hedefProje, p, kanca.ad)) eksik.push('kanca/' + kanca.ad);
    return { ad, kaynak: kayit.kaynak, surum: kayit.surum, yol: kayit.yol, durum: kayit.durum || 'ok', eksik, degisen };
  });
}

export function kaldir({ ad, proje, platform = '', kuruCalisma = false, calistir = calistirVarsayilan, uv = 'uv', npm = 'npm' }) {
  const hedefProje = kok(proje || depoKoku());
  const hedefKok = path.join(hedefProje, '.agents');
  const p = platformAlgila({ proje: hedefProje, platform });
  const manifest = manifestOku(hedefKok);
  const kayit = manifest.paketler[ad];
  if (!kayit) throw new Error('bu depoda yüklü değil: ' + ad);
  if (manifestKayitTuru(kayit) !== 'proje-kur') throw new Error('bu kayıt skills-yukle paketine ait; skills-yukle.mjs kaldir kullan: ' + ad);
  const digerleri = new Set();
  const digerMcp = new Set();
  const digerDosyalar = new Set();
  const digerKurallar = new Set();
  const digerKancalar = new Set();
  for (const [digerAd, diger] of Object.entries(manifest.paketler)) {
    if (digerAd === ad) continue;
    for (const beceri of diger.beceriler || []) digerleri.add(beceri);
    for (const m of diger.mcp || []) digerMcp.add((m.platform || p) + '|' + m.ad);
    for (const d of diger.dosyalar || []) digerDosyalar.add(d.hedef);
    for (const k of diger.kurallar || []) digerKurallar.add((k.dosya || 'AGENTS.md') + '|' + k.ad);
    for (const k of diger.kancalar || []) digerKancalar.add((k.platform || p) + '|' + k.ad);
  }
  for (const beceri of kayit.beceriler || []) if (!beceriAdiGecerliMi(beceri)) throw new Error('manifestte geçersiz beceri adı: ' + String(beceri));
  for (const yol of kayit.indirilenler || []) hedefYol(hedefProje, yol);
  for (const pk of kayit.pipPaketleri || []) venvDizini(hedefProje, pk.venv);
  const silinen = [];
  const atlanan = [];
  for (const beceri of kayit.beceriler || []) {
    if (digerleri.has(beceri)) { atlanan.push({ beceri, neden: 'baska-paket' }); continue; }
    const yol = path.join(hedefKok, 'skills', beceri);
    const ozet = kayit.ozetler?.[beceri];
    const ozetVar = Boolean(ozet && Object.keys(ozet).length);
    if (fs.existsSync(yol) && (!ozetVar || ozetDegistiMi(yol, ozet))) {
      atlanan.push({ beceri, neden: ozetVar ? 'degismis' : 'ozet-yok' });
      continue;
    }
    if (!kuruCalisma && fs.existsSync(yol)) fs.rmSync(yol, { recursive: true, force: true });
    silinen.push(beceri);
  }
  for (const m of kayit.mcp || []) {
    const anahtar = (m.platform || p) + '|' + m.ad;
    if (digerMcp.has(anahtar)) { atlanan.push({ mcp: m.ad, neden: 'baska-paket' }); continue; }
    if (!kuruCalisma) { try { mcpSil(hedefProje, m.platform || p, m.ad); } catch (e) { atlanan.push({ mcp: m.ad, neden: e instanceof Error ? e.message : String(e) }); continue; } }
    silinen.push('mcp:' + m.ad);
  }
  for (const yol of kayit.indirilenler || []) {
    if (!kuruCalisma) fs.rmSync(hedefYol(hedefProje, yol), { force: true });
    silinen.push('indir:' + yol);
  }
  for (const pk of kayit.pipPaketleri || []) {
    const digerPip = Object.entries(manifest.paketler).some(([digerAd, diger]) => digerAd !== ad && (diger.pipPaketleri || []).some((x) => x.paket === pk.paket && x.venv === pk.venv));
    if (digerPip) { atlanan.push({ paket: pk.paket, neden: 'baska-paket' }); continue; }
    if (!kuruCalisma) {
      try {
        calistir(uv, ['pip', 'uninstall', '--python', venvPython(hedefProje, pk.venv), pk.paket], { cwd: hedefProje });
      } catch (e) {
        atlanan.push({ paket: pk.paket, neden: e instanceof Error ? e.message : String(e) });
        continue;
      }
    }
    silinen.push('pip:' + pk.paket);
  }
  for (const paket of kayit.npmPaketleri || []) {
    const digerNpm = Object.entries(manifest.paketler).some(([digerAd, diger]) => digerAd !== ad && (diger.npmPaketleri || []).includes(paket));
    if (digerNpm) { atlanan.push({ paket, neden: 'baska-paket' }); continue; }
    if (!kuruCalisma) {
      try {
        calistir(npm, ['uninstall', paket], { cwd: hedefProje });
      } catch (e) {
        atlanan.push({ paket, neden: e instanceof Error ? e.message : String(e) });
        continue;
      }
    }
    silinen.push('npm:' + paket);
  }
  for (const dosya of kayit.dosyalar || []) {
    if (digerDosyalar.has(dosya.hedef)) { atlanan.push({ dosya: dosya.hedef, neden: 'baska-paket' }); continue; }
    const yol = hedefYol(hedefProje, dosya.hedef);
    if (!fs.existsSync(yol)) continue;
    const korunanAyar = path.basename(yol) === '.gitignore' && ['yerel.json', 'ayar.json'].some((ad) => fs.existsSync(path.join(path.dirname(yol), ad)));
    if (korunanAyar) { atlanan.push({ dosya: dosya.hedef, neden: 'kullanici-ayari' }); continue; }
    const mevcutOzet = createHash('sha256').update(fs.readFileSync(yol)).digest('hex');
    if (mevcutOzet !== dosya.sha256) { atlanan.push({ dosya: dosya.hedef, neden: 'degismis' }); continue; }
    if (!kuruCalisma) {
      fs.rmSync(yol, { force: true });
      try {
        fs.rmdirSync(path.dirname(yol));
      } catch { /* dizin boş değilse ya da korunuyorsa dokunulmaz */ }
    }
    silinen.push('dosya:' + dosya.hedef);
  }
  for (const kural of kayit.kurallar || []) {
    const dosya = kural.dosya || 'AGENTS.md';
    if (digerKurallar.has(dosya + '|' + kural.ad)) { atlanan.push({ kural: kural.ad, neden: 'baska-paket' }); continue; }
    const yol = hedefYol(hedefProje, dosya);
    if (!fs.existsSync(yol)) continue;
    const mevcut = fs.readFileSync(yol, 'utf8');
    const sonuc = kuralSil(mevcut, kural.ad);
    if (!sonuc.var) continue;
    if (!kuruCalisma) metinYaz(yol, sonuc.metin);
    silinen.push('kural:' + kural.ad);
  }
  for (const kanca of kayit.kancalar || []) {
    const platformAdi = kanca.platform || p;
    if (digerKancalar.has(platformAdi + '|' + kanca.ad)) { atlanan.push({ kanca: kanca.ad, neden: 'baska-paket' }); continue; }
    if (!kuruCalisma) { try { if (!kancaSil(hedefProje, platformAdi, kanca.ad)) continue; } catch (e) { atlanan.push({ kanca: kanca.ad, neden: e instanceof Error ? e.message : String(e) }); continue; } }
    silinen.push('kanca:' + kanca.ad);
  }
  const hataVar = atlanan.some((a) => a.neden !== 'baska-paket' && a.neden !== 'kullanici-ayari');
  if (!kuruCalisma) {
    if (hataVar) {
      manifest.paketler[ad] = { ...kayit, durum: 'kaldir-hatasi' };
    } else {
      delete manifest.paketler[ad];
    }
    manifestYaz(hedefKok, manifest);
  }
  return { ad, silinen, atlanan, durum: hataVar ? 'kaldir-hatasi' : 'kaldirildi', geriAlinamaz: kayit.geriAlinamaz || [] };
}

export function temizle({ proje, platform = '', kuruCalisma = false, calistir = calistirVarsayilan, uv = 'uv', npm = 'npm' }) {
  const hedefProje = kok(proje || depoKoku());
  const manifest = manifestOku(path.join(hedefProje, '.agents'));
  const sonuc = { silinen: [], atlanan: [] };
  for (const ad of Object.keys(manifest.paketler)) {
    if (manifestKayitTuru(manifest.paketler[ad]) !== 'proje-kur') {
      sonuc.atlanan.push({ ad, neden: 'skills-yukle-kaydi' });
      continue;
    }
    try {
      const r = kaldir({ ad, proje: hedefProje, platform, kuruCalisma, calistir, uv, npm });
      sonuc.silinen.push(...r.silinen);
      sonuc.atlanan.push(...r.atlanan);
      if (r.durum === 'kaldir-hatasi') sonuc.atlanan.push({ ad, neden: 'kaldir-hatasi' });
    } catch (e) {
      sonuc.atlanan.push({ ad, neden: e instanceof Error ? e.message : String(e) });
    }
  }
  return sonuc;
}

function yaz(sonuc, json) {
  if (json) { console.log(JSON.stringify(sonuc, null, 2)); return; }
  if (Array.isArray(sonuc)) {
    if (!sonuc.length) { console.log('(kayıt yok)'); return; }
    for (const oge of sonuc) {
      if (oge.durum === 'kuruldu') {
        console.log(oge.ad + ' | kuruldu | ' + oge.hedef + ' | ' + (oge.surumler && oge.surumler.length ? 'sürüm ' + oge.surumler.join(', ') : 'beceri') + ' | doğrulama ok');
      } else if (oge.durum === 'zaten-yuklu') {
        console.log(oge.ad + ' | zaten yüklü | ' + oge.hedef);
      } else if (oge.durum === 'plan') {
        console.log(oge.ad + ' | plan | ' + oge.platform);
        for (const adim of oge.adimlar) console.log('  ' + adim.tip + ': ' + (adim.spec || adim.kaynak || adim.ad || adim.komut || adim.hedef));
      } else if (oge.silinen) {
        console.log(oge.ad + ' | silinen ' + oge.silinen.length + ' | atlanan ' + oge.atlanan.length);
        for (const a of oge.atlanan) console.log('  atlandı: ' + JSON.stringify(a));
      } else if (oge.adimlar && oge.dogrula) {
        console.log(oge.ad + ' | ' + oge.platform + ' | ' + oge.adimlar.length + ' adım');
        for (const adim of oge.adimlar) console.log('  ' + adim.tip + ': ' + (adim.spec || adim.kaynak || adim.ad || adim.komut || adim.hedef));
      } else if (oge.eksik) {
        console.log(oge.ad + ' | ' + (oge.surum || '-') + ' | ' + (oge.eksik.length ? 'eksik: ' + oge.eksik.join(', ') : 'tam') + (oge.degisen && oge.degisen.length ? ' | değişen: ' + oge.degisen.join(', ') : ''));
      } else {
        console.log(oge.ad + ' | ' + (oge.tip || '') + ' | ' + (oge.kapsam || 'proje') + ' | ' + (oge.yuklu ? 'yüklü' : 'yüklü değil') + (oge.neden ? ' | neden: ' + oge.neden : ''));
      }
    }
    return;
  }
  if (sonuc.durum === 'plan') { console.log(sonuc.ad + ' | plan | ' + sonuc.platform); for (const a of sonuc.adimlar) console.log('  ' + a.tip + ': ' + (a.spec || a.kaynak || a.ad || a.komut || a.hedef)); return; }
  if (sonuc.durum === 'zaten-yuklu') { console.log(sonuc.ad + ' | zaten yüklü | ' + sonuc.hedef); return; }
  if (sonuc.durum === 'kuruldu') { console.log(sonuc.ad + ' | kuruldu | ' + sonuc.hedef + ' | ' + (sonuc.surumler.length ? 'sürüm ' + sonuc.surumler.join(', ') : 'beceri') + ' | doğrulama ok'); return; }
  if (sonuc.silinen) { console.log(sonuc.ad + ' | silinen ' + sonuc.silinen.length + ' | atlanan ' + sonuc.atlanan.length); for (const a of sonuc.atlanan) console.log('  atlandı: ' + JSON.stringify(a)); return; }
  console.log(JSON.stringify(sonuc, null, 2));
}

async function ana() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      katalog: { type: 'string', default: '' },
      proje: { type: 'string', default: '' },
      platform: { type: 'string', default: '' },
      json: { type: 'boolean', default: false },
      'kuru-calisma': { type: 'boolean', default: false },
      guncelle: { type: 'boolean', default: false },
      zorla: { type: 'boolean', default: false },
      yardim: { type: 'boolean', default: false }
    }
  });
  const katalogYolu = values.katalog || varsayilanKatalog();
  const proje = kok(values.proje || depoKoku());
  const komut = positionals[0] || 'yardim';
  const adlar = positionals.slice(1);
  const platform = platformAlgila({ proje, platform: values.platform, zorunlu: !['liste', 'yardim'].includes(komut) });
  if (values.yardim || komut === 'yardim') {
    console.log('Kullanım: proje-kur liste | durum | plan <ad|url> | kur <ad|url...> | kaldir <ad...> | temizle [--proje <dizin>] [--platform zcode|antigravity|opencode|dsh] [--katalog <yol>] [--json] [--kuru-calisma] [--guncelle]');
    console.log('Katalog: ' + katalogYolu);
    return;
  }
  const katalog = katalogOku(katalogYolu);
  if (komut === 'liste') {
    const manifest = manifestOku(path.join(proje, '.agents'));
    yaz([
      ...katalog.kayitlar.map((kayit) => ({ ad: kayit.ad, tip: kayit.adimlar.map((a) => a.tip).join('+'), kapsam: kayit.kapsam || 'proje', yuklu: Boolean(manifest.paketler[kayit.ad]) })),
      ...(katalog.dislananlar || []).map((kayit) => ({ ad: kayit.ad, tip: 'dislanan', kapsam: 'dislandi', yuklu: false, neden: kayit.neden }))
    ], values.json);
    return;
  }
  if (komut === 'durum') { yaz(durum({ proje, platform }), values.json); return; }
  if (komut === 'plan' || values['kuru-calisma']) {
    if (!adlar.length) throw new Error('plan için en az bir ad ya da URL gerekli');
    const sonuc = [];
    for (const ad of adlar) {
      const kayit = kayitBul(katalog, ad);
      if (!kayit) throw new Error('katalogda bulunamadı: ' + ad);
      sonuc.push(values['kuru-calisma'] ? await kur({ kayit, proje, platform, kuruCalisma: true, guncelle: values.guncelle, zorla: values.zorla }) : planCikar(kayit, { proje, platform }));
    }
    yaz(sonuc, values.json);
    return;
  }
  if (komut === 'kur') {
    if (!adlar.length) throw new Error('kur için en az bir ad ya da URL gerekli');
    const sonuc = [];
    for (const ad of adlar) {
      const kayit = kayitBul(katalog, ad);
      if (!kayit) throw new Error('katalogda bulunamadı: ' + ad);
      sonuc.push(await kur({ kayit, proje, platform, kuruCalisma: values['kuru-calisma'], guncelle: values.guncelle, zorla: values.zorla }));
    }
    yaz(sonuc, values.json);
    return;
  }
  if (komut === 'kaldir') {
    if (!adlar.length) throw new Error('kaldir için en az bir ad gerekli');
    const sonuc = adlar.map((ad) => kaldir({ ad, proje, platform, kuruCalisma: values['kuru-calisma'] }));
    yaz(sonuc, values.json);
    return;
  }
  if (komut === 'temizle') { yaz(temizle({ proje, platform, kuruCalisma: values['kuru-calisma'] }), values.json); return; }
  throw new Error('bilinmeyen komut: ' + komut + '; liste, durum, plan, kur, kaldir, temizle');
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  ana().catch((e) => {
    console.error('Proje kurulum hatası: ' + (e instanceof Error ? e.message : String(e)));
    process.exit(1);
  });
}
