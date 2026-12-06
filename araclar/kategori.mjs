#!/usr/bin/env node
// Kategori yönetimi: pasif araç kategorilerini açar/kapatır; MCP, beceri kökü ve durum dosyasını birlikte günceller.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, renameSync, copyFileSync, statSync, lstatSync, unlinkSync, rmSync, symlinkSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { varsayilanAktif } from './platform-varsayilanlari.mjs';

const KOK = dirname(fileURLToPath(import.meta.url));
const EV = process.env.KATEGORI_EV || homedir();
const MANIFEST = process.env.KATEGORI_MANIFEST || (existsSync(join(KOK, 'kategoriler.md')) ? join(KOK, 'kategoriler.md') : join(KOK, '..', '01-yuklenecekler', 'kategoriler.md'));
const AKTIF = join(EV, '.agents', 'skills');
const PAKET = join(EV, '.agents', 'skills-packs');
const DURUM = join(EV, '.agents', 'kategori-durum.json');
const WB = join(EV, '.workbuddy', 'skills');

const ARGS = process.argv.slice(2);
const DRY = ARGS.includes('--dry-run') || ARGS.includes('-n');
const JSON_CIKTI = ARGS.includes('--json');
const EYLEMLER = ['durum', 'ac', 'kapat', 'varsayilan'];
const EYLEM = ARGS.find((a) => EYLEMLER.includes(a)) || 'durum';
const KATEGORI_ARG = ARGS.find((a) => !a.startsWith('-') && !EYLEMLER.includes(a));

const PLATFORMLAR = [
  { ad: 'zcode', dosya: join(EV, '.zcode', 'cli', 'config.json'), tip: 'json', kok: (c) => c.mcp?.servers, alan: 'enabled', ters: false },
  { ad: 'opencode', dosya: join(EV, '.config', 'opencode', 'opencode.jsonc'), tip: 'json', kok: (c) => c.mcp, alan: 'enabled', ters: false },
  { ad: 'antigravity', dosya: join(EV, '.gemini', 'config', 'mcp_config.json'), tip: 'json', kok: (c) => c.mcpServers, alan: 'disabled', ters: true },
  { ad: 'dsh', dosya: join(EV, '.dsh', 'cordis.patch.yml'), tip: 'yaml' }
];
// context-mode 2.2.4 Antigravity'yi UNSUPPORTED_HOSTS içinde tutar; çekirdek aç/kapat bu platformda sunucuyu açmaz.
const MCP_PLATFORM_ISTISNALARI = { 'context-mode': ['antigravity'] };

function damga() {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return 'v' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes());
}

function yedekAl(dosya) {
  const yedek = dosya + '.yedek-' + damga() + '-' + process.pid;
  copyFileSync(dosya, yedek);
  const dizin = dirname(dosya);
  const ad = basename(dosya);
  const eskiler = readdirSync(dizin).filter((x) => x.startsWith(ad + '.yedek-')).sort();
  while (eskiler.length > 2) rmSync(join(dizin, eskiler.shift()), { force: true });
  return yedek;
}

function varMi(p) {
  try { lstatSync(p); return true; } catch { return false; }
}

function desenEsle(desen, ad) {
  const parcalar = desen.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + parcalar.join('.*') + '$').test(ad);
}

function kategoriOku() {
  const satirlar = readFileSync(MANIFEST, 'utf8').split(/\r?\n/);
  const kategoriler = [];
  let tablo = false;
  for (const satir of satirlar) {
    if (satir.startsWith('## ')) { tablo = false; continue; }
    if (!satir.startsWith('|')) continue;
    const h = satir.split('|').map((x) => x.trim());
    if (h[1] === 'Kategori') { tablo = true; continue; }
    if (!tablo || !h[1] || h[1].startsWith('---')) continue;
    const liste = (hucre) => (hucre === '—' || !hucre ? [] : hucre.split(',').map((x) => x.trim()).filter(Boolean));
    kategoriler.push({ ad: h[1], varsayilan: h[2], mcp: liste(h[3]), beceri: liste(h[4]), cli: h[5] || '' });
  }
  return kategoriler;
}

function packDizinleri() {
  if (!existsSync(PAKET)) return [];
  return readdirSync(PAKET).map((ad) => join(PAKET, ad)).filter((p) => statSync(p).isDirectory());
}

function beceriAdlari() {
  const adlar = new Set();
  for (const dizin of [AKTIF, ...packDizinleri()]) {
    if (!existsSync(dizin)) continue;
    for (const ad of readdirSync(dizin)) if (existsSync(join(dizin, ad, 'SKILL.md'))) adlar.add(ad);
  }
  return [...adlar].sort();
}

function paketBul(ad) {
  for (const dizin of packDizinleri()) if (existsSync(join(dizin, ad, 'SKILL.md'))) return dizin;
  return null;
}

function kategoriBecerileri(kategori, adlar) {
  return adlar.filter((ad) => kategori.beceri.some((desen) => desenEsle(desen, ad)));
}

function jsonAyar(platform, alias, aktif) {
  if (!existsSync(platform.dosya)) return { platform: platform.ad, sunucu: alias, durum: 'dosya-yok' };
  let c;
  try { c = JSON.parse(readFileSync(platform.dosya, 'utf8')); } catch (e) { return { platform: platform.ad, sunucu: alias, durum: 'okunamadi', hata: String(e) }; }
  const kok = platform.kok(c);
  if (!kok || !kok[alias]) return { platform: platform.ad, sunucu: alias, durum: 'sunucu-yok' };
  const once = platform.ters ? kok[alias][platform.alan] !== true : kok[alias][platform.alan] !== false;
  if (once === aktif) return { platform: platform.ad, sunucu: alias, durum: 'degisiklik-yok', once, sonra: aktif };
  if (DRY) return { platform: platform.ad, sunucu: alias, durum: 'plan', once, sonra: aktif };
  kok[alias][platform.alan] = platform.ters ? !aktif : aktif;
  yedekAl(platform.dosya);
  writeFileSync(platform.dosya, JSON.stringify(c, null, 2) + '\n', 'utf8');
  return { platform: platform.ad, sunucu: alias, durum: 'yazildi', once, sonra: aktif };
}

function dshAyar(alias, aktif) {
  const platform = PLATFORMLAR.find((p) => p.tip === 'yaml');
  if (!existsSync(platform.dosya)) return { platform: 'dsh', sunucu: alias, durum: 'dosya-yok' };
  const satirlar = readFileSync(platform.dosya, 'utf8').split(/\r?\n/);
  const bloklar = [];
  let i = 0;
  while (i < satirlar.length) {
    const m = satirlar[i].match(/^(\s*)(#\s*)?- id:\s*/);
    if (!m) { i++; continue; }
    const girinti = m[1].length;
    let j = i + 1;
    while (j < satirlar.length) {
      const n = satirlar[j].match(/^(\s*)(#\s*)?- id:\s*/);
      if (n && n[1].length === girinti) break;
      j++;
    }
    bloklar.push([i, j]);
    i = j;
  }
  const kacis = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blok = bloklar.find(([bas, son]) => satirlar.slice(bas, son).some((s) => new RegExp('^\\s*(#\\s*)?serverName:\\s*[\'"]?' + kacis + '[\'"]?\\s*$').test(s)));
  if (!blok) return { platform: 'dsh', sunucu: alias, durum: 'sunucu-yok' };
  const [bas, son] = blok;
  const once = !/^\s*#/.test(satirlar[bas]);
  if (once === aktif) return { platform: 'dsh', sunucu: alias, durum: 'degisiklik-yok', once, sonra: aktif };
  if (DRY) return { platform: 'dsh', sunucu: alias, durum: 'plan', once, sonra: aktif };
  for (let k = bas; k < son; k++) {
    const m = satirlar[k].match(/^(\s*)(#\s*)?(.*)$/);
    if (!m || !m[3].trim()) continue;
    satirlar[k] = m[1] + (aktif ? m[3] : '# ' + m[3]);
  }
  yedekAl(platform.dosya);
  writeFileSync(platform.dosya, satirlar.join('\n'), 'utf8');
  return { platform: 'dsh', sunucu: alias, durum: 'yazildi', once, sonra: aktif };
}

function dshDurum(alias) {
  const platform = PLATFORMLAR.find((p) => p.tip === 'yaml');
  if (!existsSync(platform.dosya)) return 'yok';
  const satirlar = readFileSync(platform.dosya, 'utf8').split(/\r?\n/);
  const kacis = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (let i = 0; i < satirlar.length; i++) {
    const m = satirlar[i].match(/^(\s*)(#\s*)?- id:\s*/);
    if (!m) continue;
    const girinti = m[1].length;
    let j = i + 1;
    while (j < satirlar.length) {
      const n = satirlar[j].match(/^(\s*)(#\s*)?- id:\s*/);
      if (n && n[1].length === girinti) break;
      j++;
    }
    const blok = satirlar.slice(i, j);
    if (blok.some((s) => new RegExp('^\\s*(#\\s*)?serverName:\\s*[\'"]?' + kacis + '[\'"]?\\s*$').test(s))) return /^\s*#/.test(satirlar[i]) ? 'kapali' : 'acik';
    i = j - 1;
  }
  return 'yok';
}

function mcpAyarPlatform(alias, hedef) {
  const sonuc = [];
  for (const platform of PLATFORMLAR) {
    const aktif = hedef(platform, alias);
    if (aktif && (MCP_PLATFORM_ISTISNALARI[alias] || []).includes(platform.ad)) {
      sonuc.push({ platform: platform.ad, sunucu: alias, durum: 'platform-desteklemiyor' });
      continue;
    }
    sonuc.push(platform.tip === 'yaml' ? dshAyar(alias, aktif) : jsonAyar(platform, alias, aktif));
  }
  return sonuc;
}

function mcpAyar(alias, aktif) {
  return mcpAyarPlatform(alias, () => aktif);
}

function wbEkle(ad) {
  const hedef = join(WB, ad);
  if (existsSync(hedef)) return 'var';
  if (DRY) return 'plan';
  mkdirSync(WB, { recursive: true });
  const kaynak = join(AKTIF, ad);
  if (!existsSync(kaynak)) return 'kaynak-yok';
  if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `New-Item -ItemType Junction -Path '${hedef}' -Target '${kaynak}' | Out-Null`], { stdio: 'pipe' });
  else symlinkSync(kaynak, hedef, 'dir');
  return 'eklendi';
}

function wbSil(ad) {
  const hedef = join(WB, ad);
  if (!varMi(hedef)) return 'yok';
  if (DRY) return 'plan';
  try { unlinkSync(hedef); } catch { execFileSync('cmd', ['/c', 'rmdir', hedef], { stdio: 'pipe' }); }
  return 'silindi';
}

function beceriTasi(ad, kaynakKok, hedefKok) {
  const kaynak = join(kaynakKok, ad);
  const hedef = join(hedefKok, ad);
  if (!existsSync(kaynak)) return 'yok';
  if (existsSync(hedef)) return 'cakisma';
  if (DRY) return 'plan';
  mkdirSync(hedefKok, { recursive: true });
  renameSync(kaynak, hedef);
  return 'tasindi';
}

function durumOku() {
  try { return JSON.parse(readFileSync(DURUM, 'utf8')); } catch { return {}; }
}

function durumYaz(kayit) {
  if (DRY) return;
  mkdirSync(dirname(DURUM), { recursive: true });
  writeFileSync(DURUM, JSON.stringify(kayit, null, 2) + '\n', 'utf8');
}

function kategoriBul(ad) {
  const ALIASLAR = { seo: 'seo-geo', 'tersine': 'tersine-muhendislik', 'video-uygulama': 'video' };
  const hedef = ALIASLAR[ad] || ad;
  const kategori = kategoriOku().find((k) => k.ad === hedef);
  if (!kategori) throw new Error('kategori bulunamadı: ' + (ad || '(boş)') + '; geçerli: ' + kategoriOku().map((k) => k.ad).join(', '));
  return kategori;
}

function ac(kategori, hedef = () => true) {
  const adlar = beceriAdlari();
  const uyeler = kategoriBecerileri(kategori, adlar);
  const mcp = kategori.mcp.flatMap((alias) => mcpAyarPlatform(alias, (platform) => hedef(platform, alias)));
  const beceri = [];
  const wb = [];
  for (const ad of uyeler) {
    const aktifYol = join(AKTIF, ad);
    if (existsSync(aktifYol)) { wb.push({ ad, durum: wbEkle(ad) }); continue; }
    const kaynak = paketBul(ad);
    const durum = kaynak ? beceriTasi(ad, kaynak, AKTIF) : 'yok';
    if (durum === 'tasindi' || (DRY && kaynak)) wb.push({ ad, durum: wbEkle(ad) });
    beceri.push({ ad, durum });
  }
  return { kategori: kategori.ad, islem: 'ac', mcp, beceri, wb };
}

function kapat(kategori, hedef = () => false) {
  if (kategori.ad === 'cekirdek') throw new Error('çekirdek kategorisi kapatılamaz');
  const adlar = beceriAdlari();
  const uyeler = kategoriBecerileri(kategori, adlar);
  const mcp = kategori.mcp.flatMap((alias) => mcpAyarPlatform(alias, (platform) => hedef(platform, alias)));
  const beceri = [];
  const wb = [];
  for (const ad of uyeler) {
    const durum = beceriTasi(ad, AKTIF, join(PAKET, kategori.ad));
    beceri.push({ ad, durum });
    wb.push({ ad, durum: wbSil(ad) });
  }
  return { kategori: kategori.ad, islem: 'kapat', mcp, beceri, wb };
}

function durum() {
  const kategoriler = kategoriOku();
  const adlar = beceriAdlari();
  const kayit = durumOku();
  const sonuc = [];
  for (const kategori of kategoriler) {
    const uyeler = kategoriBecerileri(kategori, adlar);
    const aktif = uyeler.filter((ad) => existsSync(join(AKTIF, ad))).length;
    const paket = uyeler.filter((ad) => paketBul(ad)).length;
    const mcp = [];
    for (const alias of kategori.mcp) {
      for (const platform of PLATFORMLAR) {
        if (platform.tip === 'yaml') {
          mcp.push({ platform: platform.ad, sunucu: alias, durum: dshDurum(alias) });
        } else if (existsSync(platform.dosya)) {
          try {
            const c = JSON.parse(readFileSync(platform.dosya, 'utf8'));
            const kayitSunucu = platform.kok(c)?.[alias];
            mcp.push({ platform: platform.ad, sunucu: alias, durum: kayitSunucu ? (platform.ters ? (kayitSunucu.disabled === true ? 'kapali' : 'acik') : (kayitSunucu.enabled === false ? 'kapali' : 'acik')) : 'yok' });
          } catch (e) { mcp.push({ platform: platform.ad, sunucu: alias, durum: 'okunamadi', hata: String(e) }); }
        }
      }
    }
    const kayitli = kayit[kategori.ad]?.durum;
    const cikarim = aktif > 0 ? 'aktif' : paket > 0 ? 'pasif' : 'bilinmiyor';
    sonuc.push({ kategori: kategori.ad, varsayilan: kategori.varsayilan, kayit: kayitli || null, cikarim, beceri: { aktif, paket, toplam: uyeler.length }, mcp });
  }
  return sonuc;
}

function yaz(sonuc) {
  if (JSON_CIKTI) { console.log(JSON.stringify(sonuc, null, 2)); return; }
  if (Array.isArray(sonuc)) {
    for (const k of sonuc) {
      const mcpOzet = k.mcp.length ? k.mcp.map((m) => m.platform + ':' + m.sunucu + '=' + m.durum).join(', ') : 'MCP yok';
      console.log(k.kategori + ' | varsayılan=' + k.varsayilan + ' | kayıt=' + (k.kayit || '-') + ' | çıkarım=' + k.cikarim + ' | beceri aktif/paket/toplam=' + k.beceri.aktif + '/' + k.beceri.paket + '/' + k.beceri.toplam + ' | ' + mcpOzet);
    }
    return;
  }
  for (const m of sonuc.mcp || []) console.log('MCP ' + m.platform + ' ' + m.sunucu + ': ' + m.durum + (m.durum === 'plan' ? ' (' + (m.once ? 'açık' : 'kapalı') + ' -> ' + (m.sonra ? 'açık' : 'kapalı') + ')' : ''));
  for (const b of sonuc.beceri || []) console.log('Beceri ' + b.ad + ': ' + b.durum);
  for (const w of sonuc.wb || []) if (w.durum !== 'var') console.log('WorkBuddy ' + w.ad + ': ' + w.durum);
}

try {
  if (EYLEM === 'durum') {
    yaz(durum());
  } else if (EYLEM === 'varsayilan') {
    const kategoriler = kategoriOku();
    const kayit = durumOku();
    const sonuclar = [];
    for (const kategori of kategoriler) {
      const hedef = (platform, alias) => varsayilanAktif(kategori.varsayilan, platform.ad, alias);
      const r = kategori.varsayilan === 'pasif' ? kapat(kategori, hedef) : ac(kategori, hedef);
      kayit[kategori.ad] = { durum: kategori.varsayilan, guncelleme: new Date().toISOString(), beceri: r.beceri.length, mcp: r.mcp.length };
      sonuclar.push(r);
    }
    const gecerli = new Set(kategoriler.map((k) => k.ad));
    for (const anahtar of Object.keys(kayit)) if (!gecerli.has(anahtar)) delete kayit[anahtar];
    durumYaz(kayit);
    if (JSON_CIKTI) console.log(JSON.stringify(sonuclar, null, 2));    else { for (const r of sonuclar) yaz(r); console.log('Varsayılan durum uygulandı' + (DRY ? ' (dry-run).' : '. MCP değişiklikleri için ajanı yeniden başlatın.')); }
  } else {
    const kategori = kategoriBul(KATEGORI_ARG);
    const r = EYLEM === 'ac' ? ac(kategori) : kapat(kategori);
    const kayit = durumOku();
    kayit[kategori.ad] = { durum: EYLEM === 'ac' ? 'aktif' : 'pasif', guncelleme: new Date().toISOString(), beceri: r.beceri.length, mcp: r.mcp.length };
    durumYaz(kayit);
    yaz(r);
    if (!JSON_CIKTI) console.log(kategori.ad + ': ' + (EYLEM === 'ac' ? 'açıldı' : 'kapatıldı') + (DRY ? ' (dry-run).' : '. MCP değişiklikleri için ajanı yeniden başlatın.'));
  }
} catch (e) {
  console.error('Kategori hatası: ' + (e instanceof Error ? e.message : String(e)));
  process.exit(1);
}
