// Global kurulum adaptörü: manifestteki npm, uv, release ve beceri satırlarını planlar, uygular ve durum kaydını tutar.
import fs from 'node:fs';
import path from 'node:path';
import osMod from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  arsivCikar, beceriKaynaklariTopla, becerileriYerlestir, gitEtiketleri, gitKlonla, gitRefCoz,
  hataMesaji, indirDosya, indirMetin, jsonAtomikYaz, jsonOku, komutCalistir, komutYolu, npmCalistir,
  npmSurumAl, ortamKur, pypiSurumAl, sha256Bekle, sha256Dosya, surumKarsilastir, tekKokDizin, webVarMi,
  workbuddyBagla, gexe
} from './kurulum-arac.mjs';

const BETIK_DIZINI = path.dirname(fileURLToPath(import.meta.url));
export const MANIFEST_YOLU = path.join(BETIK_DIZINI, 'kurulum-manifesti.json');
export const DURUM_ADI = 'kurulum-durum.json';
const DURUM_SURUM = 1;
const KURULUM_ZAMAN_ASIMI = 900000;
const KOMUT_ZAMAN_ASIMI = 120000;

export function manifestDogrula(veri) {
  const hatalar = [];
  if (!veri || typeof veri !== 'object' || Array.isArray(veri)) return ['Manifest nesne değil'];
  if (veri.surum !== 1) hatalar.push('Manifest sürümü 1 olmalı');
  const opsiyoneller = Array.isArray(veri.opsiyoneller) ? veri.opsiyoneller : [];
  if (!opsiyoneller.length) hatalar.push('Manifest opsiyoneller listesi boş');
  const opsiyonelIdler = new Set();
  for (const opsiyon of opsiyoneller) {
    if (!opsiyon || typeof opsiyon.id !== 'string' || !opsiyon.id) { hatalar.push('Opsiyonel kimliği eksik'); continue; }
    if (opsiyonelIdler.has(opsiyon.id)) hatalar.push('Yinelenen opsiyonel: ' + opsiyon.id);
    opsiyonelIdler.add(opsiyon.id);
    if (!Array.isArray(opsiyon.bilesenler) || !opsiyon.bilesenler.length) hatalar.push('Opsiyonel bileşeni yok: ' + opsiyon.id);
  }
  const bilesenler = Array.isArray(veri.bilesenler) ? veri.bilesenler : [];
  if (!bilesenler.length) hatalar.push('Manifest bilesenler listesi boş');
  const idler = new Set();
  const turler = new Set(['npm', 'uv', 'release', 'skill-git']);
  for (const b of bilesenler) {
    if (!b || typeof b.id !== 'string' || !b.id) { hatalar.push('Bileşen kimliği eksik'); continue; }
    if (idler.has(b.id)) hatalar.push('Yinelenen bileşen: ' + b.id);
    idler.add(b.id);
    if (!turler.has(b.tur)) hatalar.push('Geçersiz bileşen türü: ' + b.id);
    if (b.kapsam !== 'cekirdek' && b.kapsam !== 'cekirdek-windows' && b.kapsam !== 'opsiyonel') hatalar.push('Geçersiz kapsam: ' + b.id);
    if (b.kapsam === 'opsiyonel' && !opsiyonelIdler.has(b.opsiyonel)) hatalar.push('Opsiyonel seçime bağlı değil: ' + b.id);
    if (b.tur === 'npm' && !b.paket) hatalar.push('npm paketi eksik: ' + b.id);
    if (b.tur === 'uv' && (!b.paket || !b.spec)) hatalar.push('uv paketi/spec eksik: ' + b.id);
    if (b.tur === 'release' && (!b.repo || !b.varliklar || !b.sha256)) hatalar.push('release repo/varliklar/sha256 eksik: ' + b.id);
    if (b.tur === 'skill-git' && (!b.repo || !b.ref || !Array.isArray(b.beceriler) || !b.beceriler.length)) hatalar.push('skill-git repo/ref/beceriler eksik: ' + b.id);
    if (b.gelistirmeDenetimi !== undefined && typeof b.gelistirmeDenetimi !== 'boolean') hatalar.push('gelistirmeDenetimi boolean olmalı: ' + b.id);
    if (JSON.stringify(b).includes('@latest')) hatalar.push('Yüzen @latest yasak: ' + b.id);
  }
  for (const opsiyon of opsiyoneller) for (const b of opsiyon.bilesenler || []) if (!idler.has(b)) hatalar.push('Opsiyonel ' + opsiyon.id + ' bilinmeyen bileşen: ' + b);
  const tarayici = veri.tarayici;
  if (!tarayici || !Array.isArray(tarayici.ayarYolu) || !tarayici.varsayilanPortlar) hatalar.push('Manifest tarayici bölümü eksik');
  return hatalar;
}

export function manifestOku(yol = MANIFEST_YOLU) {
  const veri = jsonOku(yol, null);
  if (!veri) throw new Error('Kurulum manifesti okunamadı: ' + yol);
  const hatalar = manifestDogrula(veri);
  if (hatalar.length) throw new Error('Kurulum manifesti geçersiz: ' + hatalar.join('; '));
  return veri;
}

export function durumYolu(kok) {
  return path.join(kok, DURUM_ADI);
}

export function durumOku(kok) {
  const veri = jsonOku(durumYolu(kok), null);
  if (!veri || typeof veri !== 'object' || Array.isArray(veri)) return { surum: DURUM_SURUM, bilesenler: {}, opsiyoneller: null, tarayici: null };
  return {
    surum: DURUM_SURUM,
    os: veri.os || '',
    arch: veri.arch || '',
    platformlar: Array.isArray(veri.platformlar) ? veri.platformlar : [],
    opsiyoneller: Array.isArray(veri.opsiyoneller) ? veri.opsiyoneller : null,
    bilesenler: veri.bilesenler && typeof veri.bilesenler === 'object' && !Array.isArray(veri.bilesenler) ? veri.bilesenler : {},
    tarayici: veri.tarayici || null,
    guncelleme: veri.guncelleme || ''
  };
}

export function opsiyonellerCoz(manifest, ham) {
  if (ham === undefined || ham === null) return null;
  const deger = Array.isArray(ham) ? ham.join(',') : String(ham);
  const kirpik = deger.trim().toLowerCase();
  const idler = manifest.opsiyoneller.map((o) => o.id);
  if (!kirpik || kirpik === 'hic' || kirpik === 'hiç' || kirpik === 'hicbirini' || kirpik === 'yok') return [];
  if (kirpik === 'hepsi' || kirpik === 'tumu' || kirpik === 'tümü') return [...idler];
  const sonuc = [];
  for (const parca of kirpik.split(',').map((p) => p.trim()).filter(Boolean)) {
    const opsiyon = manifest.opsiyoneller.find((o) => o.id.toLowerCase() === parca || String(o.ad).toLowerCase() === parca || o.bilesenler.includes(parca));
    if (!opsiyon) throw new Error('Bilinmeyen opsiyonel: ' + parca + ' (geçerli: ' + idler.join(', ') + ' ya da hepsi|hic)');
    if (!sonuc.includes(opsiyon.id)) sonuc.push(opsiyon.id);
  }
  return sonuc;
}

export function bilinenBeceriAdlari(kurallar) {
  const adlar = [];
  for (const kural of kurallar || []) {
    if (kural.tip === 'secili-dizinler') adlar.push(...(kural.adlar || []));
    else if (kural.tip === 'dizin' || kural.tip === 'icerik') adlar.push(kural.hedef);
  }
  return [...new Set(adlar.filter(Boolean))];
}

function npmPaketDizini(npmKok, paket) {
  return path.join(npmKok, paket);
}

function npmPaketSurumu(dizin) {
  const manifest = jsonOku(path.join(dizin, 'package.json'), null);
  return manifest && typeof manifest.version === 'string' ? manifest.version : '';
}

function varsayilanNpmKok(ev, env, os) {
  if (os === 'win32') return path.join(env.APPDATA || path.join(ev, 'AppData', 'Roaming'), 'npm', 'node_modules');
  if (os === 'darwin') return '/usr/local/lib/node_modules';
  return path.join(env.NPM_PREFIX || '/usr/local', 'lib', 'node_modules');
}

function uvListeCoz(metin) {
  const sonuc = {};
  for (const satir of String(metin || '').split(/\r?\n/)) {
    if (/^\s|^-/.test(satir)) continue;
    const eslesme = satir.match(/^(\S+)\s+v?(\d[^\s]*)/);
    if (eslesme) sonuc[eslesme[1]] = eslesme[2];
  }
  return sonuc;
}

export function hedefYol(bilesen, { ev, env, os, arch = process.arch }) {
  const exe = gexe(os);
  if (bilesen.hedef) {
    const parcalar = bilesen.hedef.map((p) => {
      if (p === 'localappdata') return env.LOCALAPPDATA || path.join(ev, 'AppData', 'Local');
      return String(p).replace(/\{exe\}/g, exe);
    });
    return path.join(...parcalar);
  }
  return path.join(ev, ...(bilesen.hedefDizin || ['.local', 'bin']), String(bilesen.ikili || bilesen.id).replace(/\{exe\}/g, exe));
}

function ikiliSurum(yol, env) {
  if (!fs.existsSync(yol)) return '';
  const sonuc = komutCalistir(yol, ['--version'], { env, timeout: 15000 });
  if (sonuc.kod !== 0) return '';
  const eslesme = sonuc.cikti.match(/(\d+\.\d+(?:\.\d+)*)/);
  return eslesme ? eslesme[1] : '';
}

export function kuruluDurumlariTopla({ manifest, ev, kok, env = process.env, os = process.platform, arch = process.arch }) {
  const npmSonuc = npmCalistir(['root', '-g'], { env, timeout: KOMUT_ZAMAN_ASIMI });
  const npmKok = npmSonuc.kod === 0 && npmSonuc.cikti ? npmSonuc.cikti.split(/\r?\n/)[0].trim() : varsayilanNpmKok(ev, env, os);
  const npm = {};
  for (const b of manifest.bilesenler.filter((x) => x.tur === 'npm')) {
    const dizin = npmPaketDizini(npmKok, b.paket);
    const surum = npmPaketSurumu(dizin);
    if (surum) npm[b.paket] = { surum, dizin };
  }
  const uvYolu = komutYolu('uv', { env, kok: ev, os });
  const uv = {};
  let uvHata = '';
  if (uvYolu) {
    const sonuc = komutCalistir(uvYolu, ['tool', 'list'], { env, timeout: KOMUT_ZAMAN_ASIMI });
    if (sonuc.kod === 0) Object.assign(uv, uvListeCoz(sonuc.cikti));
    else uvHata = sonuc.hata || sonuc.cikti || 'uv tool list başarısız';
  } else uvHata = 'uv komutu bulunamadı';
  const release = {};
  for (const b of manifest.bilesenler.filter((x) => x.tur === 'release')) {
    const yol = hedefYol(b, { ev, env, os, arch });
    const varMi = fs.existsSync(yol);
    release[b.id] = { yol, var: varMi, surum: varMi ? ikiliSurum(yol, env) : '' };
  }
  return { npmKok, npm, uv, uvHata, release, beceriKok: path.join(ev, '.agents', 'skills') };
}

function beceriHedefleriVarMi(kok, adlar) {
  if (!Array.isArray(adlar)) return false;
  return adlar.every((ad) => fs.existsSync(path.join(kok, ad, 'SKILL.md')));
}

function beceriTespiti(bilesen, ev, durum) {
  const kok = path.join(ev, '.agents', 'skills');
  const kayit = durum.bilesenler[bilesen.id];
  if (bilesen.tur === 'npm') {
    const adlar = bilinenBeceriAdlari(bilesen.beceriler);
    return adlar.length ? adlar.every((ad) => fs.existsSync(path.join(kok, ad, 'SKILL.md'))) : true;
  }
  if (kayit && Array.isArray(kayit.beceriler) && kayit.beceriler.length) return kayit.beceriler.every((ad) => fs.existsSync(path.join(kok, ad, 'SKILL.md')));
  return false;
}

export async function opsiyonellerTespit({ manifest, ev, kok, env, os, durum, kurulu = null }) {
  const gorunum = kurulu || kuruluDurumlariTopla({ manifest, ev, kok, env, os });
  const sonuc = [];
  for (const opsiyon of manifest.opsiyoneller) {
    const secili = opsiyon.bilesenler.some((id) => {
      const b = manifest.bilesenler.find((x) => x.id === id);
      if (!b) return false;
      if (b.tur === 'npm') return Boolean(gorunum.npm[b.paket]);
      if (b.tur === 'uv') return Boolean(gorunum.uv[b.paket]);
      if (b.tur === 'release') return Boolean(gorunum.release[b.id] && gorunum.release[b.id].var);
      if (b.tur === 'skill-git') return beceriTespiti(b, ev, durum) || (b.tespitBeceri || []).some((ad) => fs.existsSync(path.join(ev, '.agents', 'skills', ad, 'SKILL.md')));
      return false;
    });
    if (secili) sonuc.push(opsiyon.id);
  }
  return sonuc;
}

export function gereksinimDenetle({ manifest, platformlar = [], env = process.env, ev = osMod.homedir(), os = process.platform }) {
  const hatalar = [];
  const gerek = manifest.gereksinimler || {};
  if (gerek.node && surumKarsilastir(process.versions.node, gerek.node) < 0) hatalar.push('Node.js en az ' + gerek.node + ' olmalı (kurulu: ' + process.versions.node + ')');
  if (platformlar.includes('zcode') && gerek.nodeZcodeKanca && surumKarsilastir(process.versions.node, gerek.nodeZcodeKanca) < 0) {
    hatalar.push('ZCode context-mode kancaları için Node.js en az ' + gerek.nodeZcodeKanca + ' olmalı (kurulu: ' + process.versions.node + ')');
  }
  if (gerek.git && !komutYolu('git', { env, kok: ev, os })) hatalar.push('git komutu bulunamadı');
  if (gerek.uv && !komutYolu('uv', { env, kok: ev, os })) hatalar.push('uv komutu bulunamadı (Serena ve Docling satırları için gerekli)');
  return hatalar;
}

export function chromeAdaylari({ os = process.platform, env = process.env, ev = osMod.homedir() } = {}) {
  const adaylar = [];
  const ekle = (yol, tur) => {
    if (yol && fs.existsSync(yol) && !adaylar.some((a) => a.yol === yol)) adaylar.push({ yol, tur });
  };
  if (os === 'win32') {
    const pfx = [env.ProgramFiles || 'C:\\Program Files', env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', env.LOCALAPPDATA || path.join(ev, 'AppData', 'Local')];
    for (const kok of pfx) {
      ekle(path.join(kok, 'Google', 'Chrome', 'Application', 'chrome.exe'), 'chrome');
      ekle(path.join(kok, 'chrome-win64', 'chrome.exe'), 'cft');
    }
    ekle(path.join(env.USERPROFILE || ev, 'chrome-win64', 'chrome.exe'), 'cft');
  } else if (os === 'darwin') {
    ekle('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'chrome');
    ekle('/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'cft');
  } else {
    for (const ad of ['google-chrome', 'chromium', 'chromium-browser']) {
      const yol = komutYolu(ad, { env, kok: ev, os });
      if (yol) ekle(yol, 'chrome');
    }
    ekle('/snap/bin/chromium', 'chrome');
  }
  return adaylar;
}

function chromeYoluCoz(deger, adaylar) {
  const metin = String(deger || '').trim();
  if (!metin) return '';
  if (/^\d+$/.test(metin)) {
    const sira = Number(metin) - 1;
    return adaylar[sira] ? adaylar[sira].yol : '';
  }
  return metin;
}

export async function opsiyonellerKarar({ manifest, ev, kok, env = process.env, os = process.platform, secim = null, durum, tespit = false, sor, kurulu = null }) {
  if (secim !== null) return opsiyonellerCoz(manifest, secim);
  if (durum && Array.isArray(durum.opsiyoneller)) return durum.opsiyoneller;
  if (tespit) return opsiyonellerTespit({ manifest, ev, kok, env, os, durum, kurulu });
  if (typeof sor === 'function') {
    const idler = manifest.opsiyoneller.map((o) => o.id);
    const cevap = await sor('Opsiyonel paketler (' + idler.join(', ') + ') — hepsi / hic / ad,ad [hic]: ');
    return opsiyonellerCoz(manifest, String(cevap || 'hic').trim() || 'hic');
  }
  return [];
}

export async function hedefleriCoz({ manifest, secim = [], os = process.platform, arch = process.arch, env = process.env, fetchFn = fetch, token = '' }) {
  const hedefler = {};
  for (const b of manifest.bilesenler) {
    if (b.os && !b.os.includes(os)) { hedefler[b.id] = { durum: 'atla', neden: 'atlandı (işletim sistemi)' }; continue; }
    if (b.kapsam === 'opsiyonel' && !secim.includes(b.opsiyonel)) { hedefler[b.id] = { durum: 'atla', neden: 'atlandı (opsiyonel)' }; continue; }
    try {
      if (b.tur === 'npm') {
        const sonuc = await npmSurumAl(b.paket, { fetchFn });
        hedefler[b.id] = { durum: 'hedef', surum: sonuc.surum };
      } else if (b.tur === 'uv') {
        const sonuc = await pypiSurumAl(b.paket, { fetchFn });
        hedefler[b.id] = { durum: 'hedef', surum: sonuc.surum };
      } else if (b.tur === 'release') {
        const repoUrl = 'https://github.com/' + b.repo + '.git';
        const tags = gitEtiketleri(repoUrl, { env });
        const kalip = b.varliklar && b.varliklar[os + '-' + arch] ? String(b.varliklar[os + '-' + arch]) : '';
        if (!kalip) throw new Error('Bu işletim sistemi/mimari için varlık kalıbı yok: ' + os + '-' + arch);
        let bulunan = null;
        for (const etiket of tags.slice(0, 20)) {
          const surum = etiket.replace(/^v/i, '');
          const varlik = kalip.replace(/\{surum\}/g, surum);
          const kok = 'https://github.com/' + b.repo + '/releases/download/' + encodeURIComponent(etiket) + '/';
          const varlikUrl = kok + encodeURIComponent(varlik);
          if (!(await webVarMi(varlikUrl, { fetchFn, token }))) continue;
          const shaAd = String(b.sha256).replace(/\{varlik\}/g, varlik);
          bulunan = { etiket, surum, varlik, varlikUrl, shaAd, shaUrl: kok + encodeURIComponent(shaAd) };
          break;
        }
        if (!bulunan) throw new Error('Uygun release varlığı bulunamadı: ' + b.repo + ' (' + os + '-' + arch + ')');
        hedefler[b.id] = { durum: 'hedef', ...bulunan };
      } else if (b.tur === 'skill-git') {
        const ref = await gitRefCoz(b.repo, b.ref, { env, basDenetle: b.gelistirmeDenetimi === true });
        hedefler[b.id] = {
          durum: 'hedef', etiket: ref.etiket, commit: ref.commit, surum: ref.etiket || ref.commit.slice(0, 12),
          ...(b.gelistirmeDenetimi === true && ref.etiket ? { yayin: { etiket: ref.etiket, etiketCommit: ref.commit || '', basCommit: ref.basCommit || '', etiketsiz: ref.etiketsiz === true } } : {})
        };
      }
    } catch (hata) {
      hedefler[b.id] = { durum: 'hata', hata: hataMesaji(hata) };
    }
  }
  return hedefler;
}

// Bileşen başına tek karar: kurulu sürüm ve beceri varlığı yalnız burada okunur; uygulama adımı paketDegistir'e uyar, yeniden algılamaz.
function durumHesabi(b, hedef, kurulu, durum) {
  const kayit = durum.bilesenler[b.id] || null;
  if (b.tur === 'skill-git') {
    const adlar = kayit && Array.isArray(kayit.beceriler) ? kayit.beceriler : [];
    const beceriVar = adlar.length > 0 && beceriHedefleriVarMi(kurulu.beceriKok, adlar);
    const yayin = hedef.yayin ? { yayin: hedef.yayin } : {};
    if (!kayit) return { durum: 'kur', kurulu: '', hedef: hedef.etiket || hedef.commit || '', etiket: hedef.etiket, beceriEksik: true, not: 'ilk kurulum', ...yayin };
    const ayniEtiket = hedef.etiket ? kayit.etiket === hedef.etiket : kayit.commit === hedef.commit;
    if (beceriVar && ayniEtiket) return { durum: 'ayni', kurulu: kayit.etiket || kayit.commit || '', hedef: hedef.etiket || hedef.commit || '', etiket: hedef.etiket, beceriEksik: false, ...yayin };
    return { durum: 'guncelle', kurulu: kayit.etiket || kayit.commit || '', hedef: hedef.etiket || hedef.commit || '', etiket: hedef.etiket, beceriEksik: !beceriVar, ...yayin };
  }
  const npmMi = b.tur === 'npm';
  const releaseMi = b.tur === 'release';
  const algilanan = npmMi ? (kurulu.npm[b.paket] ? kurulu.npm[b.paket].surum : '')
    : releaseMi ? (kurulu.release[b.id] ? kurulu.release[b.id].surum : '')
    : (kurulu.uv[b.paket] || '');
  const kuruluMu = releaseMi ? Boolean(kurulu.release[b.id] && kurulu.release[b.id].var) : Boolean(algilanan);
  const kayitli = releaseMi && kayit && kayit.surum ? kayit.surum : '';
  const adlar = npmMi ? bilinenBeceriAdlari(b.beceriler) : releaseMi && kayit && Array.isArray(kayit.beceriler) ? kayit.beceriler : [];
  const beceriBeklenir = npmMi ? adlar.length > 0 : releaseMi ? Boolean(b.beceriler) : false;
  const beceriEksik = beceriBeklenir && !(adlar.length > 0 && beceriHedefleriVarMi(kurulu.beceriKok, adlar));
  const ortak = {
    kurulu: algilanan || kayitli, hedef: hedef.surum, ...(releaseMi ? { etiket: hedef.etiket } : {}), beceriEksik,
    paketDegistir: !kuruluMu || !algilanan || surumKarsilastir(algilanan, hedef.surum) < 0
  };
  if (!kuruluMu) return { durum: 'kur', ...ortak, kurulu: '', not: npmMi && b.kutuphane ? 'genel npm kütüphanesi' : '' };
  const karsilastir = surumKarsilastir(ortak.kurulu, hedef.surum);
  if (karsilastir < 0) return { durum: 'guncelle', ...ortak };
  if (beceriEksik) return { durum: 'guncelle', ...ortak, not: releaseMi ? 'ikili güncel, beceri eksik' : 'paket güncel, beceri eksik' };
  return { durum: 'ayni', ...ortak, beceriEksik: false, not: karsilastir > 0 ? 'kurulu sürüm hedeften yeni; düşürülmez' : '' };
}

export function kurulumPlaniOlustur({ manifest, ev, os = process.platform, arch = process.arch, platformlar = [], secim = [], hedefler, kurulu, durum, chrome = {} }) {
  const bilesenler = [];
  const atlananlar = [];
  for (const b of manifest.bilesenler) {
    const hedef = hedefler[b.id] || { durum: 'hata', hata: 'Hedef çözülmedi' };
    if (hedef.durum === 'atla') {
      bilesenler.push({ id: b.id, ad: b.ad, tur: b.tur, kapsam: b.kapsam, durum: 'atla', neden: hedef.neden });
      atlananlar.push({ id: b.id, ad: b.ad, neden: hedef.neden });
      continue;
    }
    if (hedef.durum === 'hata') {
      bilesenler.push({ id: b.id, ad: b.ad, tur: b.tur, kapsam: b.kapsam, durum: 'hata', hata: hedef.hata });
      continue;
    }
    const hesap = durumHesabi(b, hedef, kurulu, durum);
    bilesenler.push({ id: b.id, ad: b.ad, tur: b.tur, kapsam: b.kapsam, ...hesap, paket: b.paket || b.repo || '', mcpAd: b.mcpAd || '' });
  }
  const tarayiciYolu = path.join(ev, ...manifest.tarayici.ayarYolu);
  const chromeDegisir = Boolean(chrome && (chrome.uygulama || chrome.kisisel || chrome.kisayol));
  const tarayici = { ayarYolu: tarayiciYolu, ayarVar: fs.existsSync(tarayiciYolu), degisir: !fs.existsSync(tarayiciYolu) || chromeDegisir };
  const ozet = { kur: 0, guncelle: 0, ayni: 0, atla: 0, hata: 0 };
  for (const b of bilesenler) ozet[b.durum] = (ozet[b.durum] || 0) + 1;
  return {
    olusturma: new Date().toISOString(), os, arch, platformlar, opsiyoneller: secim,
    bilesenler, atlananlar, tarayici, ozet
  };
}

async function serenaInitKur({ env, ev, os }) {
  const yol = path.join(ev, '.serena', 'serena_config.yml');
  if (fs.existsSync(yol)) return { atlandi: true, neden: 'yapılandırma mevcut' };
  const komut = komutYolu('serena', { env, kok: ev, os });
  if (!komut) throw new Error('serena komutu bulunamadı (uv tool kurulumu sonrası)');
  const sonuc = komutCalistir(komut, ['init'], { env: ortamKur({ SERENA_USAGE_REPORTING: 'false', DO_NOT_TRACK: '1' }, env), timeout: KOMUT_ZAMAN_ASIMI });
  if (sonuc.kod !== 0) throw new Error('serena init başarısız: ' + (sonuc.hata || sonuc.cikti));
  return { atlandi: false };
}

function contextModeKancaVarMi(ev) {
  const yap = jsonOku(path.join(ev, '.zcode', 'cli', 'config.json'), null);
  const events = yap && yap.hooks && yap.hooks.events ? yap.hooks.events : null;
  if (!events) return false;
  for (const liste of Object.values(events)) {
    if (!Array.isArray(liste)) continue;
    for (const grup of liste) {
      const hooks = Array.isArray(grup && grup.hooks) ? grup.hooks : [];
      for (const kanca of hooks) {
        const metin = JSON.stringify([kanca && kanca.command, kanca && kanca.args]);
        if (metin.includes('context-mode') || metin.includes('hook.mjs')) return true;
      }
    }
  }
  return false;
}

async function contextModeKur({ ev, env, npmKok, platformlar }) {
  if (!platformlar.includes('zcode')) return { atlandi: true, neden: 'ZCode seçili değil' };
  if (contextModeKancaVarMi(ev)) return { atlandi: true, neden: 'kancalar mevcut' };
  const cli = path.join(npmKok, 'context-mode', 'cli.mjs');
  if (!fs.existsSync(cli)) throw new Error('context-mode cli.mjs bulunamadı: ' + cli);
  const sonuc = komutCalistir(process.execPath, [cli, 'setup', '--agents', 'zcode', '--yes', '--no-input'], { env, timeout: KOMUT_ZAMAN_ASIMI });
  if (sonuc.kod !== 0) throw new Error('context-mode setup başarısız: ' + (sonuc.hata || sonuc.cikti));
  return { atlandi: false };
}

// npm paketindeki girdi betiğini (package.json bin dahil) çözer; paket kurulu değilse Türkçe hata verir.
function npmGirdiYolu(npmKok, paket, girdi) {
  const dizin = npmPaketDizini(npmKok, paket);
  const dogrudan = path.join(dizin, ...String(girdi).split('/'));
  if (fs.existsSync(dogrudan)) return dogrudan;
  const manifest = jsonOku(path.join(dizin, 'package.json'), null);
  if (manifest && manifest.bin) {
    const aday = typeof manifest.bin === 'string' ? manifest.bin : (manifest.bin[paket] || Object.values(manifest.bin)[0]);
    if (typeof aday === 'string') {
      const yol = path.join(dizin, ...aday.split('/'));
      if (fs.existsSync(yol)) return yol;
    }
  }
  throw new Error('npm paketi girdisi bulunamadı: ' + paket + ' (' + girdi + ')');
}

async function npmKur({ b, hedef, env, npmKok }) {
  const sonuc = npmCalistir(['install', '-g', '--ignore-scripts', b.paket + '@' + hedef.surum], {
    env: ortamKur({ npm_config_update_notifier: 'false', DO_NOT_TRACK: '1', ...(b.ortam || {}) }, env), timeout: KURULUM_ZAMAN_ASIMI
  });
  if (sonuc.kod !== 0) throw new Error('npm kurulumu başarısız (' + b.paket + '@' + hedef.surum + '): ' + (sonuc.hata || sonuc.cikti));
  const sonSurum = npmPaketSurumu(npmPaketDizini(npmKok, b.paket));
  if (sonSurum !== hedef.surum) throw new Error('npm doğrulaması başarısız: ' + b.paket + ' beklenen ' + hedef.surum + ', bulunan ' + (sonSurum || '(yok)'));
  return { atlandi: false, surum: sonSurum };
}

async function uvKur({ b, hedef, env, ev, os }) {
  const uvYolu = komutYolu('uv', { env, kok: ev, os });
  if (!uvYolu) throw new Error('uv komutu bulunamadı');
  const args = ['tool', 'install'];
  if (b.python) args.push('-p', b.python);
  args.push(b.spec + '==' + hedef.surum, ...(b.ekArgumanlar || []));
  const sonuc = komutCalistir(uvYolu, args, { env: ortamKur({ UV_NO_PROGRESS: '1', DO_NOT_TRACK: '1', ...(b.ortam || {}) }, env), timeout: KURULUM_ZAMAN_ASIMI });
  if (sonuc.kod !== 0) throw new Error('uv kurulumu başarısız (' + b.spec + '==' + hedef.surum + '): ' + (sonuc.hata || sonuc.cikti));
  const sonSurum = await kuruluUvSurumu(uvYolu, b.paket, env);
  if (sonSurum !== hedef.surum) throw new Error('uv doğrulaması başarısız: ' + b.paket + ' beklenen ' + hedef.surum + ', bulunan ' + (sonSurum || '(yok)'));
  return { atlandi: false, surum: sonSurum };
}

async function kuruluUvSurumu(uvYolu, paket, env) {
  const sonuc = komutCalistir(uvYolu, ['tool', 'list'], { env, timeout: KOMUT_ZAMAN_ASIMI });
  if (sonuc.kod !== 0) return '';
  return uvListeCoz(sonuc.cikti)[paket] || '';
}

function ripwireTarama(bin, yollar, ad, env) {
  if (!bin || !fs.existsSync(bin)) return { kod: 0, uyari: '' };
  let kod = 0;
  const uyarilar = [];
  for (const yol of yollar) {
    if (!fs.existsSync(yol)) { uyarilar.push('tarama kaynağı yok (' + ad + ')'); kod = Math.max(kod, 1); continue; }
    const bayrak = fs.statSync(yol).isDirectory() ? '--scan-skills=' : '--scan-skill=';
    const sonuc = komutCalistir(bin, [bayrak + yol], { env, timeout: 60000 });
    if (sonuc.kod === 2) { kod = 2; uyarilar.push('KRİTİK bulgu: ' + ad); break; }
    if (sonuc.kod === 1) { kod = Math.max(kod, 1); uyarilar.push('uyarı: ' + ad); continue; }
    if (sonuc.kod !== 0) { kod = Math.max(kod, 1); uyarilar.push('tarama çalışmadı (' + ad + '): ' + (sonuc.hata || sonuc.cikti).slice(0, 200)); }
  }
  return { kod, uyari: [...new Set(uyarilar)].join('; ') };
}

function becerileriKur({ kaynakKok, kurallar, kok, ev, env, os, durum }) {
  const tarayici = komutYolu('ripwire', { env, kok: ev, os }) || (durum.bilesenler.ripwire && durum.bilesenler.ripwire.yol) || '';
  const kaynaklar = beceriKaynaklariTopla(kaynakKok, kurallar);
  const guvenli = [];
  const uyarilar = [];
  for (const kaynak of kaynaklar) {
    const taranacak = kaynak.tip === 'icerik' ? kaynak.ogeler.map((oge) => oge.kaynak) : [kaynak.kaynak];
    const tarama = ripwireTarama(tarayici, taranacak, kaynak.ad, env);
    if (tarama.kod === 2) { uyarilar.push(tarama.uyari + ' — kopyalanmadı'); continue; }
    if (tarama.uyari) uyarilar.push(tarama.uyari);
    guvenli.push(kaynak);
  }
  if (!guvenli.length) return { beceriler: [], uyarilar };
  const beceriler = becerileriYerlestir(guvenli, kok);
  workbuddyBagla(ev, beceriler, { os });
  return { beceriler, uyarilar };
}

async function becerileriUygula({ b, hedef, ev, env, os, durum, npmKok, kaynakKok }) {
  if (!b.beceriler) return { beceriler: [], uyarilar: [] };
  let kok = kaynakKok;
  if (b.tur === 'npm') {
    kok = npmPaketDizini(npmKok, b.paket);
    if (!fs.existsSync(kok)) throw new Error('npm paket dizini bulunamadı: ' + b.paket);
  }
  return becerileriKur({ kaynakKok: kok, kurallar: b.beceriler, kok: path.join(ev, '.agents', 'skills'), ev, env, os, durum });
}

function shaBekle(metin, varlik) {
  const satirlar = String(metin || '').split(/\r?\n/);
  const satir = satirlar.find((s) => s.trim().split(/\s+/).pop() === varlik);
  const kaynak = satir || metin;
  return sha256Bekle(kaynak);
}

function eskiIkiliTemizle(hedefYolu) {
  const dizin = path.dirname(hedefYolu);
  if (!fs.existsSync(dizin)) return;
  for (const ad of fs.readdirSync(dizin)) {
    if (!ad.startsWith(path.basename(hedefYolu) + '.eski-')) continue;
    try { fs.rmSync(path.join(dizin, ad), { force: true }); } catch { /* çalışan eski süreç kilidi sonraki çalıştırmada düşer */ }
  }
}

async function releaseKur({ b, hedef, ev, env, os, arch, fetchFn, token, gecici }) {
  const indirilen = path.join(gecici, hedef.varlik);
  await indirDosya(hedef.varlikUrl, indirilen, { fetchFn, token });
  const ozetMetni = await indirMetin(hedef.shaUrl, { fetchFn, token });
  const beklenen = shaBekle(ozetMetni, hedef.varlik);
  if (!beklenen) throw new Error('Sağlama toplamı bulunamadı: ' + hedef.shaAd);
  const gercek = sha256Dosya(indirilen);
  if (gercek.toLowerCase() !== beklenen.toLowerCase()) throw new Error('SHA-256 eşleşmedi: ' + hedef.varlik);
  const hedefYolu = hedefYol(b, { ev, env, os, arch });
  fs.mkdirSync(path.dirname(hedefYolu), { recursive: true });
  let kaynakIkili = indirilen;
  let kok = '';
  if (b.arsiv) {
    const acilan = path.join(gecici, 'acilan');
    arsivCikar(indirilen, acilan);
    kok = tekKokDizin(acilan);
    kaynakIkili = path.join(kok, String(b.ikili).replace(/\{surum\}/g, hedef.surum).replace(/\{exe\}/g, gexe(os)));
    if (!fs.existsSync(kaynakIkili)) throw new Error('Arşivde ikili bulunamadı: ' + path.basename(kaynakIkili));
  }
  const eski = hedefYolu + '.eski-' + process.pid;
  eskiIkiliTemizle(hedefYolu);
  try {
    if (fs.existsSync(hedefYolu)) {
      fs.rmSync(eski, { force: true });
      fs.renameSync(hedefYolu, eski);
    }
    fs.copyFileSync(kaynakIkili, hedefYolu);
    if (os !== 'win32') fs.chmodSync(hedefYolu, 0o755);
  } catch (hata) {
    if (fs.existsSync(eski) && !fs.existsSync(hedefYolu)) fs.renameSync(eski, hedefYolu);
    throw new Error('İkili yerleştirilemedi (' + path.basename(hedefYolu) + '): ' + hataMesaji(hata));
  }
  let eskiKaldi = false;
  try { fs.rmSync(eski, { force: true }); } catch { eskiKaldi = true; }
  return { yol: hedefYolu, kok, eskiKaldi };
}

export function fastshKancaDuzelt(ev) {
  const yapYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  const yap = jsonOku(yapYolu, null);
  if (!yap || !yap.hooks || !yap.hooks.events || !Array.isArray(yap.hooks.events.PreToolUse)) return false;
  const liste = yap.hooks.events.PreToolUse;
  let degisti = false;
  for (const grup of liste) {
    for (const kanca of (Array.isArray(grup && grup.hooks) ? grup.hooks : [])) {
      if (!kanca || typeof kanca !== 'object') continue;
      const metin = JSON.stringify([kanca.command, kanca.args]);
      if (metin.includes('fastsh') && Object.hasOwn(kanca, 'onError')) {
        delete kanca.onError;
        degisti = true;
      }
    }
  }
  const sira = liste.findIndex((grup) => JSON.stringify(grup).includes('fastsh'));
  if (sira > 0) {
    const [grup] = liste.splice(sira, 1);
    liste.unshift(grup);
    degisti = true;
  }
  if (degisti) jsonAtomikYaz(yapYolu, yap);
  return degisti;
}

export function fastshAtikTemizle(kokDizini) {
  const silinen = [];
  const gez = (dizin, derinlik) => {
    if (derinlik > 4 || !fs.existsSync(dizin) || !fs.statSync(dizin).isDirectory()) return;
    for (const ad of fs.readdirSync(dizin)) {
      const tam = path.join(dizin, ad);
      let bilgi;
      try { bilgi = fs.lstatSync(tam); } catch { continue; }
      if (bilgi.isDirectory()) gez(tam, derinlik + 1);
      else if (ad.endsWith('.fastsh.bak')) {
        fs.rmSync(tam, { force: true });
        silinen.push(tam);
      }
    }
  };
  for (const parca of ['.zcode', '.gemini', path.join('.config', 'opencode')]) gez(path.join(kokDizini, parca), 0);
  return silinen;
}

async function fastshKur({ b, hedef, yol, env, platformlar, ev }) {
  const only = platformlar.join(',');
  for (const ek of [['--dry-run'], []]) {
    const sonuc = komutCalistir(yol, ['install', '--with-rules', '--only', only, ...ek], { env: ortamKur({ DO_NOT_TRACK: '1' }, env), timeout: KOMUT_ZAMAN_ASIMI });
    if (sonuc.kod !== 0) throw new Error('fastsh install ' + (ek.length ? '--dry-run ' : '') + 'başarısız: ' + (sonuc.hata || sonuc.cikti));
  }
  fastshKancaDuzelt(ev);
  fastshAtikTemizle(ev);
  return { kuruldu: true };
}

export async function tarayiciAyari({ manifest, ev, env = process.env, os = process.platform, depo, chrome = {}, sor, chromeDevtoolsSurum = '' }) {
  const ayarYolu = path.join(ev, ...manifest.tarayici.ayarYolu);
  const mevcut = jsonOku(ayarYolu, null);
  const mevcutVar = fs.existsSync(ayarYolu);
  const bayrakVar = Boolean(chrome && (chrome.uygulama || chrome.kisisel));
  const kisayol = String((chrome && chrome.kisayol) || '').trim().toLowerCase();
  const adaylar = chromeAdaylari({ os, env, ev });
  let uygulama = chrome && chrome.uygulama ? String(chrome.uygulama).trim() : (mevcut && mevcut.uygulama ? mevcut.uygulama : '');
  let kisisel = chrome && chrome.kisisel ? String(chrome.kisisel).trim() : (mevcut && mevcut.yasakUygulama ? mevcut.yasakUygulama : '');
  if (mevcutVar && !bayrakVar && !(kisayol === 'baslat' || kisayol === 'masaustu')) return { durum: 'korundu', yol: ayarYolu, uygulama, yasakUygulama: kisisel };
  if ((!mevcutVar || bayrakVar) && (!uygulama || !kisisel) && typeof sor === 'function' && adaylar.length) {
    const list = adaylar.map((a, i) => (i + 1) + ') [' + (a.tur === 'cft' ? 'Chrome for Testing' : 'Chrome') + '] ' + a.yol).join('\n');
    if (!uygulama) {
      const cevap = await sor('Ajanların kullanacağı test Chrome hangisi?\n' + list + '\nNumara ya da tam yol: ');
      uygulama = chromeYoluCoz(cevap, adaylar);
    }
    if (!kisisel) {
      const cevap = await sor('Dokunulmayacak kişisel Chrome hangisi?\n' + list + '\nNumara ya da tam yol [boş]: ');
      kisisel = chromeYoluCoz(cevap, adaylar);
      if (!kisisel) {
        const diger = adaylar.find((a) => a.yol !== uygulama);
        if (diger) kisisel = diger.yol;
      }
    }
  }
  if (!uygulama) {
    return { durum: mevcutVar ? 'korundu' : 'atlandi', neden: 'Chrome seçimi yok', yol: ayarYolu };
  }
  if (!fs.existsSync(uygulama)) return { durum: 'hata', hata: 'Chrome uygulama yolu bulunamadı: ' + uygulama, yol: ayarYolu };
  const yeni = { ...(mevcut && typeof mevcut === 'object' ? mevcut : {}) };
  yeni.uygulama = uygulama;
  if (kisisel) yeni.yasakUygulama = kisisel;
  if (!yeni.chromePortlari) yeni.chromePortlari = { ...manifest.tarayici.varsayilanPortlar };
  if (yeni.arkaPlanSekmeleri === undefined) yeni.arkaPlanSekmeleri = manifest.tarayici.arkaPlanSekmeleri;
  if (chromeDevtoolsSurum) yeni.chromeDevtoolsSurum = chromeDevtoolsSurum;
  const ayni = mevcutVar && JSON.stringify(mevcut) === JSON.stringify(yeni);
  if (!ayni) jsonAtomikYaz(ayarYolu, yeni);
  let kisayolSonuc = '';
  if (kisayol === 'baslat' || kisayol === 'masaustu') {
    const betik = path.join(depo || '', 'araclar', 'tarayici', 'tarayici.mjs');
    if (fs.existsSync(betik)) {
      const sonuc = komutCalistir(process.execPath, [betik, 'kisayol', '--yer', kisayol], {
        env: ortamKur({ TARAYICI_KOK: path.join(ev, '.agents') }, env), timeout: KOMUT_ZAMAN_ASIMI
      });
      kisayolSonuc = sonuc.kod === 0 ? kisayol : ('hata: ' + (sonuc.hata || sonuc.cikti));
    } else kisayolSonuc = 'hata: tarayici.mjs bulunamadı';
  }
  return { durum: ayni ? 'ayni' : 'yazildi', yol: ayarYolu, uygulama, yasakUygulama: kisisel, kisayol: kisayolSonuc };
}

async function npmBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum) {
  const { env, ev, os, kurulu } = baglam;
  const sonuc = oge.paketDegistir ? await npmKur({ b, hedef: hedefBilgi, env, npmKok: kurulu.npmKok }) : { atlandi: true };
  const eski = yeniDurum.bilesenler[b.id] || {};
  const kayit = { ...eski, id: b.id, ad: b.ad, tur: 'npm', surum: hedefBilgi.surum, kuruldu: eski.kuruldu || new Date().toISOString() };
  const beceriGerek = Boolean(b.beceriler) && (oge.durum !== 'ayni' || oge.beceriEksik || kayit.becerilerSurum !== hedefBilgi.surum || !Array.isArray(kayit.beceriler) || !kayit.beceriler.length);
  let beceriler = [];
  if (beceriGerek) {
    const r = await becerileriUygula({ b, hedef: hedefBilgi, ev, env, os, durum: yeniDurum, npmKok: kurulu.npmKok });
    kayit.beceriler = r.beceriler;
    kayit.becerilerSurum = hedefBilgi.surum;
    beceriler = r.beceriler;
    if (r.uyarilar.length) kayit.uyarilar = r.uyarilar;
  }
  for (const islem of b.kurulumSonrasi || []) {
    if (islem.tip === 'npm-komut') {
      const anahtar = 'komut:' + (islem.args || []).join(' ');
      if (oge.durum === 'ayni' && kayit.sonIslemler && kayit.sonIslemler[anahtar]) continue;
      const girdi = npmGirdiYolu(kurulu.npmKok, islem.paket, islem.girdi);
      const sonucIslem = komutCalistir(process.execPath, [girdi, ...(islem.args || [])], { env: ortamKur(islem.ortam || {}, env), timeout: KOMUT_ZAMAN_ASIMI });
      if (sonucIslem.kod !== 0) throw new Error(b.id + ' kurulum sonrası komut başarısız: ' + (sonucIslem.hata || sonucIslem.cikti));
      kayit.sonIslemler = { ...(kayit.sonIslemler || {}), [anahtar]: true };
    } else if (islem.tip === 'context-mode-setup') {
      if ((islem.platformlar || []).some((p) => baglam.platformlar.includes(p))) await contextModeKur({ ev, env, npmKok: kurulu.npmKok, platformlar: baglam.platformlar });
    }
  }
  yeniDurum.bilesenler[b.id] = kayit;
  return { id: b.id, islem: sonuc.atlandi && !beceriGerek ? 'ayni' : oge.durum, surum: hedefBilgi.surum, beceri: beceriler };
}

async function uvBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum) {
  const sonuc = oge.paketDegistir ? await uvKur({ b, hedef: hedefBilgi, env: baglam.env, ev: baglam.ev, os: baglam.os }) : { atlandi: true };
  const eski = yeniDurum.bilesenler[b.id] || {};
  const kayit = { ...eski, id: b.id, ad: b.ad, tur: 'uv', surum: hedefBilgi.surum, kuruldu: eski.kuruldu || new Date().toISOString() };
  for (const islem of b.kurulumSonrasi || []) {
    if (islem.tip === 'serena-init') await serenaInitKur({ env: ortamKur(islem.ortam || {}, baglam.env), ev: baglam.ev, os: baglam.os });
  }
  yeniDurum.bilesenler[b.id] = kayit;
  return { id: b.id, islem: sonuc.atlandi ? 'ayni' : oge.durum, surum: hedefBilgi.surum };
}

async function releaseBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum) {
  const { ev, env, os, arch, fetchFn, token, geciciKok, beceriKok, platformlar } = baglam;
  const eski = yeniDurum.bilesenler[b.id] || {};
  let kayit = { ...eski };
  const yol = hedefYol(b, { ev, env, os, arch });
  eskiIkiliTemizle(yol);
  const yenile = oge.paketDegistir || Boolean(oge.beceriEksik);
  let kok = '';
  if (yenile) {
    const dizin = path.join(geciciKok, b.id + '-gecici');
    fs.mkdirSync(dizin, { recursive: true });
    const r = await releaseKur({ b, hedef: hedefBilgi, ev, env, os, arch, fetchFn, token, gecici: dizin });
    kok = r.kok;
    if (b.beceriler) {
      const br = becerileriKur({ kaynakKok: kok, kurallar: b.beceriler, kok: beceriKok, ev, env, os, durum: yeniDurum });
      kayit.beceriler = br.beceriler;
      if (br.uyarilar.length) kayit.uyarilar = br.uyarilar;
    }
  }
  kayit = { ...kayit, id: b.id, ad: b.ad, tur: 'release', surum: hedefBilgi.surum, etiket: hedefBilgi.etiket, yol, kuruldu: kayit.kuruldu || new Date().toISOString() };
  for (const islem of b.kurulumSonrasi || []) {
    if (islem.tip !== 'fastsh-install') continue;
    const onceki = kayit.sonIslemler && kayit.sonIslemler.fastshInstall;
    if (yenile || onceki !== hedefBilgi.etiket) {
      await fastshKur({ b, hedef: hedefBilgi, yol, env, platformlar, ev });
      kayit.sonIslemler = { ...(kayit.sonIslemler || {}), fastshInstall: hedefBilgi.etiket };
    }
  }
  yeniDurum.bilesenler[b.id] = kayit;
  return { id: b.id, islem: yenile ? oge.durum : 'ayni', surum: hedefBilgi.surum, beceri: kayit.beceriler || [] };
}

// Yeni sürümde bulunmayan, bu bileşenin önceki sürümüne ait becerileri kaldırır; başka bileşenlerin ve yabancı becerilerin dizinine dokunmaz.
function eskiBecerileriTemizle({ eskiAdlar, korunanAdlar, beceriKok, ev }) {
  const korunan = new Set(korunanAdlar);
  const workbuddyKok = path.join(ev, '.workbuddy', 'skills');
  const kaldirilan = [];
  for (const ad of eskiAdlar || []) {
    if (!ad || path.basename(ad) !== ad || korunan.has(ad)) continue;
    const dizin = path.join(beceriKok, ad);
    if (!fs.existsSync(dizin)) continue;
    fs.rmSync(dizin, { recursive: true, force: true });
    try {
      const baglanti = path.join(workbuddyKok, ad);
      if (fs.lstatSync(baglanti).isSymbolicLink()) fs.rmSync(baglanti, { force: true });
    } catch { /* WorkBuddy bağlantısı yoksa atlanır */ }
    kaldirilan.push(ad);
  }
  return kaldirilan;
}

function skillGitBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum) {
  const { env, ev, os, geciciKok, beceriKok } = baglam;
  const eski = yeniDurum.bilesenler[b.id] || {};
  if (oge.durum === 'ayni') {
    yeniDurum.bilesenler[b.id] = eski;
    return { id: b.id, islem: 'ayni', surum: hedefBilgi.etiket || hedefBilgi.commit, beceri: eski.beceriler || [] };
  }
  const klon = path.join(geciciKok, b.id + '-klon');
  fs.mkdirSync(klon, { recursive: true });
  const refAdi = hedefBilgi.etiket || '';
  const klonSonuc = gitKlonla({ repo: b.repo, ref: refAdi, hedef: klon, env });
  if (hedefBilgi.commit && klonSonuc.commit !== hedefBilgi.commit && !refAdi) throw new Error('Klon commit hedefle eşleşmiyor: ' + b.id);
  const br = becerileriKur({ kaynakKok: klon, kurallar: b.beceriler, kok: beceriKok, ev, env, os, durum: yeniDurum });
  const digerAdlar = Object.entries(yeniDurum.bilesenler)
    .filter(([id]) => id !== b.id)
    .flatMap(([, kayit]) => (Array.isArray(kayit && kayit.beceriler) ? kayit.beceriler : []));
  const kaldirilan = br.beceriler.length
    ? eskiBecerileriTemizle({ eskiAdlar: eski.beceriler, korunanAdlar: [...br.beceriler, ...digerAdlar], beceriKok, ev })
    : [];
  const kayit = { ...eski, id: b.id, ad: b.ad, tur: 'skill-git', etiket: hedefBilgi.etiket || '', commit: klonSonuc.commit, surum: hedefBilgi.etiket || klonSonuc.commit.slice(0, 12), beceriler: br.beceriler, kuruldu: eski.kuruldu || new Date().toISOString() };
  if (br.uyarilar.length) kayit.uyarilar = br.uyarilar;
  yeniDurum.bilesenler[b.id] = kayit;
  return { id: b.id, islem: oge.durum, surum: kayit.surum, beceri: br.beceriler, ...(kaldirilan.length ? { kaldirilan } : {}) };
}

async function bilesenUygula(baglam, b, oge, hedefBilgi, yeniDurum) {
  if (b.tur === 'npm') return npmBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum);
  if (b.tur === 'uv') return uvBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum);
  if (b.tur === 'release') return releaseBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum);
  return skillGitBileseniUygula(baglam, b, oge, hedefBilgi, yeniDurum);
}

async function kurulumUygula({ manifest, plan, ev, kok, depo, env = process.env, os = process.platform, arch = process.arch, platformlar = [], fetchFn = fetch, token = '', chrome = {}, sor, durum = durumOku(kok), hedefler, kurulu }) {
  const yeniDurum = {
    surum: DURUM_SURUM, os, arch, platformlar: [...platformlar],
    opsiyoneller: [...(plan.opsiyoneller || [])],
    bilesenler: { ...durum.bilesenler }, tarayici: durum.tarayici || null, guncelleme: new Date().toISOString()
  };
  const hatalar = [];
  const uygulanan = [];
  const geciciKok = fs.mkdtempSync(path.join(osMod.tmpdir(), 'agents-tr-kurulum-'));
  const baglam = { manifest, plan, ev, kok, depo, env, os, arch, platformlar, fetchFn, token, chrome, sor, hedefler, kurulu, beceriKok: path.join(ev, '.agents', 'skills'), geciciKok };
  try {
    for (const oge of plan.bilesenler) {
      const b = manifest.bilesenler.find((x) => x.id === oge.id);
      if (!b || oge.durum === 'atla') continue;
      if (oge.durum === 'hata') {
        hatalar.push({ id: oge.id, ad: oge.ad, kapsam: oge.kapsam, hata: oge.hata });
        continue;
      }
      try { uygulanan.push(await bilesenUygula(baglam, b, oge, hedefler[oge.id], yeniDurum)); }
      catch (hata) { hatalar.push({ id: b.id, ad: b.ad, kapsam: b.kapsam, hata: hataMesaji(hata) }); }
    }
    const chromeDevtoolsSurum = (yeniDurum.bilesenler['chrome-devtools'] && yeniDurum.bilesenler['chrome-devtools'].surum) || '';
    const tarayici = await tarayiciAyari({ manifest, ev, env, os, depo, chrome, sor, chromeDevtoolsSurum });
    if (tarayici.durum === 'hata') hatalar.push({ id: 'tarayici', ad: 'Tarayıcı yapılandırması', kapsam: 'cekirdek', hata: tarayici.hata });
    yeniDurum.tarayici = tarayici;
    jsonAtomikYaz(durumYolu(kok), yeniDurum);
  } finally {
    fs.rmSync(geciciKok, { recursive: true, force: true });
  }
  const kritikHatalar = hatalar.filter((h) => h.kapsam !== 'opsiyonel');
  return { uygulanan, hatalar, kritikHatalar, tarayici: yeniDurum.tarayici, durum: yeniDurum, basarili: kritikHatalar.length === 0 };
}

async function kurulumOpsiyonelSecimi({ manifest, secenek, ev, kok, env, osAdi, durum, kurulu }) {
  if (secenek.opsiyoneller !== undefined && secenek.opsiyonellerEkle !== undefined) {
    throw new Error('--opsiyoneller ve --opsiyoneller-ekle birlikte kullanılamaz');
  }
  if (secenek.opsiyonellerEkle === undefined) {
    const secimHam = secenek.opsiyoneller === undefined ? null : opsiyonellerCoz(manifest, secenek.opsiyoneller);
    return opsiyonellerKarar({ manifest, ev, kok, env, os: osAdi, secim: secimHam, durum, tespit: secenek.tespit === true, sor: secenek.sor, kurulu });
  }
  const eklenecek = opsiyonellerCoz(manifest, secenek.opsiyonellerEkle);
  const mevcut = Array.isArray(durum.opsiyoneller)
    ? durum.opsiyoneller
    : await opsiyonellerTespit({ manifest, ev, kok, env, os: osAdi, durum, kurulu });
  return [...new Set([...mevcut, ...eklenecek])];
}

export async function kurulumCalistir(secenek = {}) {
  const manifest = secenek.manifest || manifestOku(secenek.manifestYolu || MANIFEST_YOLU);
  const ev = path.resolve(secenek.ev || osMod.homedir());
  const kok = path.resolve(secenek.kok || path.join(ev, '.agents', 'agents-tr'));
  const env = secenek.env || process.env;
  const osAdi = secenek.os || process.platform;
  const arch = secenek.arch || process.arch;
  const platformlar = Array.isArray(secenek.platformlar) ? secenek.platformlar : [];
  const fetchFn = secenek.fetchFn || fetch;
  const token = secenek.token || env.GITHUB_TOKEN || env.GH_TOKEN || '';
  const durum = durumOku(kok);
  const kurulu = kuruluDurumlariTopla({ manifest, ev, kok, env, os: osAdi, arch });
  const secim = await kurulumOpsiyonelSecimi({ manifest, secenek, ev, kok, env, osAdi, durum, kurulu });
  const hedefler = await hedefleriCoz({ manifest, os: osAdi, arch, env, secim, fetchFn, token });
  const chrome = secenek.chrome || {};
  const plan = kurulumPlaniOlustur({ manifest, ev, os: osAdi, arch, platformlar, secim, hedefler, kurulu, durum, chrome });
  if (secenek.kuruCalisma) return { kuruCalisma: true, ...plan };
  const sonuc = await kurulumUygula({ manifest, plan, ev, kok, depo: secenek.depo, env, os: osAdi, arch, platformlar, fetchFn, token, chrome, sor: secenek.sor, durum, hedefler, kurulu });
  return { ...sonuc, plan };
}