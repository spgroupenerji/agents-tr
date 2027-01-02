// Proje bazlı beceri paketlerini (araclar/proje-kur/paketler ve proje dizinleri) hedef projeye yükler: paketten yalnız seçilen becerileri <repo>/.agents/skills altına kopyalar.
// Komut yüzeyi `agents-tr proje` (cli-proje.mjs); bu modül yalnız işlev verir.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const MANIFEST_ADI = 'tr-yukleme.json';
export const PAKET_DESENI = /^[\w.-]{1,80}$/;
export const PAKETLER_KOKU = path.join(path.dirname(fileURLToPath(import.meta.url)), 'proje-kur', 'paketler');

// Kayıt türü: yeni kayıtlarda `tur`; eski kayıtlarda kaynak/yüklenme alanlarından çıkarılır.
export function manifestKayitTuru(kayit) {
  if (kayit && (kayit.tur === 'proje-kur' || kayit.tur === 'skills-yukle')) return kayit.tur;
  const kaynak = String((kayit && kayit.kaynak) || '');
  if (/[\\/]paketler[\\/][^\\/]+\.json$/i.test(kaynak)) return 'skills-yukle';
  if (kayit && kayit.yuklenme && !kayit.mcp && !kayit.pipPaketleri && !kayit.npmPaketleri && !kayit.indirilenler) return 'skills-yukle';
  return 'proje-kur';
}

// Depo kökünü git'ten, yoksa .git dizinini yukarı arayarak bulur; ikisi de yoksa çalışma dizini kullanılır.
export function depoKoku(baslangic = process.cwd()) {
  try {
    const kok = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: baslangic, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (kok) return path.resolve(kok);
  } catch {
    // git yoksa aşağıdaki .git taraması devreye girer.
  }
  let dizin = path.resolve(baslangic);
  for (;;) {
    if (fs.existsSync(path.join(dizin, '.git'))) return dizin;
    const ust = path.dirname(dizin);
    if (ust === dizin) return path.resolve(baslangic);
    dizin = ust;
  }
}

export function paketAdiGecerliMi(ad) {
  return typeof ad === 'string' && PAKET_DESENI.test(ad) && !ad.startsWith('-') && ad !== '.' && ad !== '..';
}

export function beceriAdiGecerliMi(ad) {
  return typeof ad === 'string' && PAKET_DESENI.test(ad) && ad !== '.' && ad !== '..';
}

const guvenliAd = beceriAdiGecerliMi;

function guvenliGoreli(yol) {
  if (typeof yol !== 'string' || !yol.trim() || path.isAbsolute(yol)) return false;
  return !yol.replace(/\\/g, '/').split('/').includes('..');
}

function klonIciYol(kok, goreli) {
  if (!guvenliGoreli(goreli)) throw new Error('kaynak yolu geçersiz: ' + goreli);
  const hedef = path.resolve(kok, goreli);
  const fark = path.relative(path.resolve(kok), hedef);
  if (fark.startsWith('..') || path.isAbsolute(fark)) throw new Error('kaynak yolu klon dışında: ' + goreli);
  return hedef;
}

// Paket dizinindeki SKILL.md taşıyan beceri klasörlerini döndürür; yol adları tek parça olmalıdır.
export function paketBecerileri(paketDizini) {
  if (!fs.existsSync(paketDizini) || !fs.statSync(paketDizini).isDirectory()) return [];
  return fs.readdirSync(paketDizini)
    .filter((ad) => ad !== '.' && ad !== '..' && path.basename(ad) === ad && fs.existsSync(path.join(paketDizini, ad, 'SKILL.md')))
    .sort();
}

export function manifestOku(hedefKok) {
  const yol = path.join(hedefKok, MANIFEST_ADI);
  if (!fs.existsSync(yol)) return { surum: 1, paketler: {} };
  let veri;
  try {
    veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
  } catch (e) {
    throw manifestBozuk(yol, e);
  }
  if (!veri || veri.surum !== 1 || !veri.paketler || typeof veri.paketler !== 'object') {
    throw manifestBozuk(yol, new Error('şema sürüm 1 değil'));
  }
  return veri;
}

function manifestBozuk(yol, hata) {
  return new Error('manifest çözülemedi (dosya yerinde; onarın ya da kaldırın): ' + yol + ' (' + (hata instanceof Error ? hata.message : String(hata)) + ')');
}

export function manifestYaz(hedefKok, manifest) {
  fs.mkdirSync(hedefKok, { recursive: true });
  const yol = path.join(hedefKok, MANIFEST_ADI);
  const gecici = yol + '.gecici-' + process.pid;
  fs.writeFileSync(gecici, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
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

import { createHash } from 'node:crypto';

// Dizindeki dosyaların göreli yol -> sha256 özetini döner; .git hariç.
export function dosyaOzetleri(dizin) {
  const ozetler = {};
  const gez = (kok, gore) => {
    let ogeler;
    try { ogeler = fs.readdirSync(kok, { withFileTypes: true }); } catch { return; }
    for (const oge of ogeler) {
      if (oge.name === '.git') continue;
      const tam = path.join(kok, oge.name);
      const rel = gore ? gore + '/' + oge.name : oge.name;
      if (oge.isDirectory()) gez(tam, rel);
      else if (oge.isFile()) ozetler[rel] = createHash('sha256').update(fs.readFileSync(tam)).digest('hex');
    }
  };
  gez(dizin, '');
  return ozetler;
}

export function ozetDegistiMi(dizin, kayitli) {
  if (!kayitli || !Object.keys(kayitli).length) return false;
  const simdiki = dosyaOzetleri(dizin);
  for (const rel of new Set([...Object.keys(kayitli), ...Object.keys(simdiki)])) {
    if (simdiki[rel] !== kayitli[rel]) return true;
  }
  return false;
}

export function sahipler(manifest) {
  const harita = new Map();
  for (const [paket, kayit] of Object.entries(manifest.paketler)) {
    for (const beceri of kayit.beceriler || []) harita.set(beceri, paket);
  }
  return harita;
}

// Paketi hedef depoya kopyalar; kayıtlı olmayan mevcut beceriye dokunmaz, çakışmayı raporlar.
// Yerel paket yoksa <paket>.json manifestindeki kaynakları geçici dizine klonlayıp becerileri adıyla bulur.

export function beceriDiziniMi(dizin) {
  return fs.existsSync(path.join(dizin, 'SKILL.md'));
}

// Kaynak ağacında SKILL.md taşıyan beceri dizinlerini derinlik sınırıyla toplar; ilk SKILL.md'de durur.
export function beceriDizinleri(kok, derinlik = 4) {
  const bulunan = [];
  const gez = (dizin, kalan) => {
    if (kalan < 0 || !fs.existsSync(dizin)) return;
    if (beceriDiziniMi(dizin)) { bulunan.push(dizin); return; }
    let ogeler;
    try { ogeler = fs.readdirSync(dizin, { withFileTypes: true }); } catch { return; }
    for (const oge of ogeler) {
      if (!oge.isDirectory() || ['.git', 'node_modules', '.cache', 'dist', 'build'].includes(oge.name)) continue;
      gez(path.join(dizin, oge.name), kalan - 1);
    }
  };
  gez(kok, derinlik);
  return bulunan.sort();
}

export function beceriBul(kok, ad) {
  return beceriDizinleri(kok).find((d) => path.basename(d) === ad) || '';
}

export function manifestPaketOku(paketKoku, paket) {
  const yol = path.join(paketKoku, paket + '.json');
  if (!fs.existsSync(yol)) return null;
  let veri;
  try { veri = JSON.parse(fs.readFileSync(yol, 'utf8')); } catch (e) { throw new Error('paket manifesti okunamadı: ' + paket + ' (' + (e instanceof Error ? e.message : String(e)) + ')'); }
  if (!veri || veri.paket !== paket || !Array.isArray(veri.kaynaklar) || !veri.kaynaklar.length) throw new Error('paket manifesti geçersiz: ' + paket);
  for (const k of veri.kaynaklar) {
    if (!k || typeof k.repo !== 'string' || !k.repo || k.repo.startsWith('-')) throw new Error('paket manifestinde geçersiz repo: ' + paket);
    if (k.uyari !== undefined && (typeof k.uyari !== 'string' || !k.uyari.trim())) throw new Error('paket manifestinde geçersiz uyarı: ' + paket);
    if (k.hepsi !== undefined && typeof k.hepsi !== 'boolean') throw new Error('paket manifestinde hepsi boolean olmalı: ' + paket);
    if (k.hepsi === true && k.beceri) throw new Error('paket manifestinde hepsi:true ile beceri birlikte olamaz: ' + paket);
    if (k.hepsi === false && !k.beceri) throw new Error('paket manifestinde hepsi:false için beceri zorunlu: ' + paket);
    if (k.desen !== undefined && (typeof k.desen !== 'string' || !k.desen.trim())) throw new Error('paket manifestinde desen boş olamaz: ' + paket);
    if (k.yol !== undefined && !guvenliGoreli(k.yol)) throw new Error('paket manifestinde geçersiz kaynak yolu: ' + paket);
    if (k.beceri !== undefined && !guvenliAd(k.beceri)) throw new Error('paket manifestinde geçersiz beceri adı: ' + paket);
    if (k.haric !== undefined && (!Array.isArray(k.haric) || k.haric.some((h) => !guvenliGoreli(h)))) throw new Error('paket manifestinde geçersiz haric değeri: ' + paket);
  }
  if (veri.lisans !== undefined && (typeof veri.lisans !== 'string' || !veri.lisans.trim())) throw new Error('paket manifestinde geçersiz lisans: ' + paket);
  if (veri.yeniden_adlandir !== undefined) {
    if (!veri.yeniden_adlandir || typeof veri.yeniden_adlandir !== 'object' || Array.isArray(veri.yeniden_adlandir)) throw new Error('paket manifestinde yeniden_adlandir nesne olmalı: ' + paket);
    for (const [eski, yeni] of Object.entries(veri.yeniden_adlandir)) {
      if (!guvenliAd(eski) || !guvenliAd(yeni)) throw new Error('paket manifestinde geçersiz yeniden_adlandir değeri: ' + paket);
    }
  }
  return veri;
}

export function klonla(repo) {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-paket-'));
  try {
    execFileSync('git', ['clone', '--depth', '1', '--', repo, gecici], { stdio: 'ignore', timeout: 120000 });
    return gecici;
  } catch (e) {
    fs.rmSync(gecici, { recursive: true, force: true });
    throw new Error('kaynak klonlanamadı: ' + repo + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
}

function commitAl(dizin) {
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dizin, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function klonlaKaynak(repo, commitler) {
  const gecici = klonla(repo);
  try {
    const commit = commitAl(gecici);
    if (!commit) throw new Error("kaynak commit'i okunamadı: " + repo);
    commitler[repo] = commit;
    return gecici;
  } catch (e) {
    fs.rmSync(gecici, { recursive: true, force: true });
    throw e;
  }
}

// Kopyalama filtresi: dışlanan yolları atlar, sembolik bağlantıyı reddeder.
function kopyalamaFiltresi(kaynakDizin, dislanan, beceri) {
  return (kaynak) => {
    const goreli = path.relative(kaynakDizin, kaynak).split(path.sep).join('/');
    if (goreli && dislanan.some((d) => goreli === d || goreli.startsWith(d + '/'))) return false;
    if (fs.lstatSync(kaynak).isSymbolicLink()) throw new Error('sembolik bağlantı reddedildi: ' + (goreli || beceri));
    return true;
  };
}

export function beceriKopyala({ kaynakDizin, beceri, hedefKok, sahip, paket, tasinan, atlanan, kuruCalisma, haric = [], zorla = false, ozetler = null }) {
  if (!guvenliAd(beceri)) throw new Error('beceri adı geçersiz: ' + String(beceri));
  if (!Array.isArray(haric) || haric.some((h) => !guvenliGoreli(h))) throw new Error('haric değerleri göreli olmalı: ' + beceri);
  const hedef = path.join(hedefKok, 'skills', beceri);
  const mevcutSahip = sahip.get(beceri);
  if (fs.existsSync(hedef) && mevcutSahip !== paket) {
    atlanan.push({ beceri, neden: mevcutSahip ? 'baska-paket' : 'yonetilmiyor' });
    return;
  }
  if (fs.existsSync(hedef) && mevcutSahip === paket && !zorla) {
    atlanan.push({ beceri, neden: 'ayni-ad' });
    return;
  }
  if (!kuruCalisma) {
    // Önce geçici dizine kopyala; yarıda patlarsa mevcut sürüm yerinde kalır.
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    const gecici = hedef + '.gecici-' + process.pid;
    fs.rmSync(gecici, { recursive: true, force: true });
    try {
      // haric: üst düzey ad ya da göreli yol öneki (ör. docs/demos); eşleşen dizin bütünüyle atlanır.
      const dislanan = [...haric, '.git'].map((d) => String(d).replace(/\\/g, '/').replace(/\/+$/, ''));
      fs.cpSync(kaynakDizin, gecici, { recursive: true, filter: kopyalamaFiltresi(kaynakDizin, dislanan, beceri) });
      fs.rmSync(hedef, { recursive: true, force: true });
      fs.renameSync(gecici, hedef);
    } catch (e) {
      fs.rmSync(gecici, { recursive: true, force: true });
      throw e;
    }
    if (ozetler) ozetler[beceri] = dosyaOzetleri(hedef);
  }
  tasinan.push(beceri);
  // Aynı çalıştırmada ikinci kaynak aynı adı üretirse sahiplik haritası güncel kalmalı; yoksa yanlış "yonetilmiyor" raporlanır.
  if (sahip && typeof sahip.set === 'function') sahip.set(beceri, paket);
}

// Kaynağın beceri dizinleri: `beceri` verilmişse o tek dizin (kaynak kökü, <kök>/<beceri> ya da adla bulunan), yoksa tüm SKILL.md dizinleri.
function kaynakDizinleri(kok, kaynak) {
  if (!kaynak.beceri) return beceriDizinleri(kok);
  let bulunan = '';
  if (kaynak.yol && beceriDiziniMi(kok)) bulunan = kok;
  else {
    const aday = path.join(kok, kaynak.beceri);
    bulunan = fs.existsSync(aday) && beceriDiziniMi(aday) ? aday : beceriBul(kok, kaynak.beceri);
    if (!bulunan && beceriDiziniMi(kok)) bulunan = kok;
  }
  if (!bulunan) throw new Error('beceri bulunamadı: ' + kaynak.beceri + ' (' + kaynak.repo + ')');
  return [bulunan];
}

function manifestPaketiYukle({ paket, paketKoku, hedefKok, kuruCalisma, zorla = false, secim = null }) {
  const veri = manifestPaketOku(paketKoku, paket);
  if (!veri) throw new Error('paket bulunamadı ya da boş: ' + paket);
  const manifest = manifestOku(hedefKok);
  const mevcut = manifest.paketler[paket];
  if (mevcut && manifestKayitTuru(mevcut) !== 'skills-yukle') throw new Error('paket adı proje-kur kaydıyla çakışıyor: ' + paket);
  const sahip = sahipler(manifest);
  const tasinan = [];
  const atlanan = [];
  const uyarilar = [];
  const ozetHaritasi = {}, commitler = {};
  const yeniden = veri.yeniden_adlandir || {};
  for (const kaynak of veri.kaynaklar) {
    const gecici = klonlaKaynak(kaynak.repo, commitler);
    try {
      const kok = kaynak.yol ? klonIciYol(gecici, kaynak.yol) : gecici;
      let dizinler = kaynakDizinleri(kok, kaynak);
      const cozumlenenAd = (dizin) => { const temel = kaynak.beceri ? kaynak.beceri : path.basename(dizin); return Object.hasOwn(yeniden, temel) ? yeniden[temel] : temel; };
      if (kaynak.desen) {
        const desen = new RegExp('^' + kaynak.desen.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
        dizinler = dizinler.filter((d) => desen.test(path.basename(d)));
      }
      // secim: yalnız adı verilen beceriler kurulur (agents-tr proje --secim ad,ad); seçime uymayan kaynak atlanır.
      if (secim && secim.length) dizinler = dizinler.filter((d) => secim.includes(cozumlenenAd(d)));
      if (!dizinler.length) {
        if (secim && secim.length) continue;
        throw new Error('paket deseni hiçbir beceriyle eşleşmedi: ' + (kaynak.desen || kaynak.beceri) + ' (' + kaynak.repo + ')');
      }
      if (kaynak.uyari) uyarilar.push(kaynak.uyari);
      for (const dizin of dizinler) {
        beceriKopyala({ kaynakDizin: dizin, beceri: cozumlenenAd(dizin), hedefKok, sahip, paket, tasinan, atlanan, kuruCalisma, haric: kaynak.haric || [], zorla, ozetler: ozetHaritasi });
      }
    } finally {
      fs.rmSync(gecici, { recursive: true, force: true });
    }
  }
  if (!kuruCalisma) {
    const onceki = manifest.paketler[paket]?.beceriler || [];
    manifest.paketler[paket] = {
      tur: 'skills-yukle',
      kaynak: path.join(paketKoku, paket + '.json'),
      yuklenme: new Date().toISOString(),
      beceriler: [...new Set([...(onceki || []).filter((b) => fs.existsSync(path.join(hedefKok, 'skills', b))), ...tasinan])].sort(),
      ozetler: { ...(manifest.paketler[paket]?.ozetler || {}), ...ozetHaritasi },
      commitler: { ...(manifest.paketler[paket]?.commitler || {}), ...commitler }
    };
    manifestYaz(hedefKok, manifest);
  }
  return { paket, kaynak: path.join(paketKoku, paket + '.json'), hedef: path.join(hedefKok, 'skills'), tasinan, atlanan, uyarilar };
}

export function paketYukle({ paket, paketKoku, hedefKok, kuruCalisma = false, zorla = false, secim = null }) {
  if (!paketAdiGecerliMi(paket)) throw new Error('paket adı geçersiz: ' + String(paket));
  const kaynak = path.join(paketKoku, paket);
  const yerel = paketBecerileri(kaynak);
  if (!yerel.length) return manifestPaketiYukle({ paket, paketKoku, hedefKok, kuruCalisma, zorla, secim });
  const beceriler = secim && secim.length ? yerel.filter((b) => secim.includes(b)) : yerel;
  const manifest = manifestOku(hedefKok);
  const mevcut = manifest.paketler[paket];
  if (mevcut && manifestKayitTuru(mevcut) !== 'skills-yukle') throw new Error('paket adı proje-kur kaydıyla çakışıyor: ' + paket);
  const sahip = sahipler(manifest);
  const tasinan = [];
  const atlanan = [];
  const ozetHaritasi = {};
  for (const beceri of beceriler) {
    beceriKopyala({ kaynakDizin: path.join(kaynak, beceri), beceri, hedefKok, sahip, paket, tasinan, atlanan, kuruCalisma, zorla, ozetler: ozetHaritasi });
  }
  if (!kuruCalisma) {
    const onceki = manifest.paketler[paket]?.beceriler || [];
    manifest.paketler[paket] = {
      tur: 'skills-yukle',
      kaynak,
      yuklenme: new Date().toISOString(),
      beceriler: [...new Set([...(onceki || []).filter((b) => fs.existsSync(path.join(hedefKok, 'skills', b))), ...tasinan])].sort(),
      ozetler: { ...(manifest.paketler[paket]?.ozetler || {}), ...ozetHaritasi }
    };
    manifestYaz(hedefKok, manifest);
  }
  return { paket, kaynak, hedef: path.join(hedefKok, 'skills'), tasinan, atlanan };
}

// Yalnız bu paketin kaydettiği becerileri siler; başka paketin ya da kullanıcının dizinine dokunmaz.
export function paketKaldir({ paket, hedefKok, kuruCalisma = false }) {
  if (!paketAdiGecerliMi(paket)) throw new Error('paket adı geçersiz: ' + String(paket));
  const manifest = manifestOku(hedefKok);
  const kayit = manifest.paketler[paket];
  if (!kayit) throw new Error('bu depoda yüklü değil: ' + paket);
  if (manifestKayitTuru(kayit) !== 'skills-yukle') throw new Error('bu kayıt proje-kur ile kurulmuş; kaldırmak için agents-tr proje kaldir kullan: ' + paket);
  if ((kayit.pipPaketleri || []).length || (kayit.npmPaketleri || []).length || (kayit.mcp || []).length) {
    throw new Error('bu kayıt proje-kur ile kurulmuş (pip/npm/mcp içerir); kaldırmak için agents-tr proje kaldir kullan: ' + paket);
  }
  const digerSahip = new Map();
  for (const [ad, veri] of Object.entries(manifest.paketler)) {
    if (ad === paket) continue;
    for (const beceri of veri.beceriler || []) digerSahip.set(beceri, ad);
  }
  const silinen = [];
  const atlanan = [];
  for (const beceri of kayit.beceriler || []) {
    if (!guvenliAd(beceri)) throw new Error('manifestte geçersiz beceri adı: ' + String(beceri));
    if (digerSahip.has(beceri)) { atlanan.push({ beceri, neden: 'baska-paket' }); continue; }
    const hedef = path.join(hedefKok, 'skills', beceri);
    const ozet = kayit.ozetler?.[beceri];
    const ozetVar = Boolean(ozet && Object.keys(ozet).length);
    if (fs.existsSync(hedef) && (!ozetVar || ozetDegistiMi(hedef, ozet))) {
      atlanan.push({ beceri, neden: ozetVar ? 'degismis' : 'ozet-yok' });
      continue;
    }
    if (!kuruCalisma && fs.existsSync(hedef)) fs.rmSync(hedef, { recursive: true, force: true });
    silinen.push(beceri);
  }
  const degisenVar = atlanan.some((a) => a.neden === 'degismis' || a.neden === 'ozet-yok');
  if (!kuruCalisma && !degisenVar) {
    delete manifest.paketler[paket];
    manifestYaz(hedefKok, manifest);
  }
  return { paket, silinen, atlanan };
}

// Yalnız skills-yukle paketlerini temizler; proje-kur kayıtlarına dokunmaz.
export function paketleriTemizle({ hedefKok, kuruCalisma = false }) {
  const manifest = manifestOku(hedefKok);
  const sonuc = { silinen: [], atlanan: [] };
  for (const ad of Object.keys(manifest.paketler)) {
    if (manifestKayitTuru(manifest.paketler[ad]) !== 'skills-yukle') {
      sonuc.atlanan.push({ beceri: ad, neden: 'proje-kur-kaydi' });
      continue;
    }
    const r = paketKaldir({ paket: ad, hedefKok, kuruCalisma });
    sonuc.silinen.push(...r.silinen);
    sonuc.atlanan.push(...r.atlanan);
  }
  return sonuc;
}
