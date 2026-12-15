#!/usr/bin/env node
// Davranışsal eval: küçük kod görevlerini geçici dizinde çalıştırır, kural/damga özetiyle birlikte başarı ve süre ölçer.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const GOREV_YOLU = join(KOK, 'araclar', 'eval', 'gorevler.json');
const VARSAYILAN_ZAMAN_ASIMI_MS = 10 * 60 * 1000;
const HATA_KIRPMA = 400;

function guvenliYol(kok, goreli) {
  if (typeof goreli !== 'string' || !goreli || isAbsolute(goreli)) throw new Error('görev dosya yolu geçersiz: ' + goreli);
  const hedef = resolve(kok, goreli);
  const fark = relative(resolve(kok), hedef);
  if (!fark || fark.startsWith('..') || isAbsolute(fark)) throw new Error('görev dosya yolu dizin dışına çıkıyor: ' + goreli);
  return hedef;
}

function dosyalariYaz(kok, dosyalar) {
  for (const [goreli, icerik] of Object.entries(dosyalar || {})) {
    const hedef = guvenliYol(kok, goreli);
    mkdirSync(dirname(hedef), { recursive: true });
    writeFileSync(hedef, String(icerik), 'utf8');
  }
}

export function gorevleriYukle(yol = GOREV_YOLU) {
  let liste;
  try {
    liste = JSON.parse(readFileSync(yol, 'utf8'));
  } catch (e) {
    throw new Error('eval görevleri okunamadı: ' + (e instanceof Error ? e.message : String(e)));
  }
  if (!Array.isArray(liste) || !liste.length) throw new Error('eval görevleri boş veya dizi değil');
  const adlar = new Set();
  for (const gorev of liste) {
    if (!gorev || typeof gorev.id !== 'string' || !gorev.id.trim()) throw new Error('eval görevi adsız');
    if (adlar.has(gorev.id)) throw new Error('eval görevi yinelenen id: ' + gorev.id);
    adlar.add(gorev.id);
    if (typeof gorev.istem !== 'string' || !gorev.istem.trim()) throw new Error('eval görevi istemsiz: ' + gorev.id);
    if (!gorev.calisma || typeof gorev.calisma !== 'object' || !Object.keys(gorev.calisma).length) throw new Error('eval görevi çalışma dosyasız: ' + gorev.id);
    if (!gorev.dogrulama || typeof gorev.dogrulama !== 'object' || !Object.keys(gorev.dogrulama).length) throw new Error('eval görevi doğrulama dosyasız: ' + gorev.id);
    if (!Array.isArray(gorev.dogrulamaKomutu) || !gorev.dogrulamaKomutu.length) throw new Error('eval görevi doğrulama komutsuz: ' + gorev.id);
    if (!gorev.cozum || typeof gorev.cozum !== 'object' || !gorev.cozum) throw new Error('eval görevi çözümsüz (kendini-dene için gerekli): ' + gorev.id);
  }
  return liste;
}

function sureliCalistir(komut, args, secenekler, zamanAsimiMs) {
  const bas = Date.now();
  const sonuc = spawnSync(komut, args, { ...secenekler, timeout: zamanAsimiMs, windowsHide: true });
  return {
    sonuc,
    sureMs: Date.now() - bas,
    zamanAsimi: sonuc.error && sonuc.error.code === 'ETIMEDOUT'
  };
}

function dogrulamaCalistir(gorev, dizin, zamanAsimiMs) {
  dosyalariYaz(dizin, gorev.dogrulama);
  const [ilk, ...args] = gorev.dogrulamaKomutu.map(String);
  const komut = ilk === 'node' ? process.execPath : ilk;
  const temizEnv = { ...process.env, NO_COLOR: '1' };
  delete temizEnv.NODE_TEST_CONTEXT;
  delete temizEnv.NODE_TEST_WORKER_ID;
  const { sonuc, sureMs, zamanAsimi } = sureliCalistir(komut, args, { cwd: dizin, encoding: 'utf8', env: temizEnv }, zamanAsimiMs);
  const gecti = !zamanAsimi && !sonuc.error && sonuc.status === 0;
  const cikti = ((sonuc.stdout || '') + (sonuc.stderr || '')).trim();
  return {
    gecti,
    cikisKodu: sonuc.status,
    sureMs,
    hata: gecti ? '' : (zamanAsimi ? 'zaman aşımı' : cikti.slice(0, HATA_KIRPMA))
  };
}

function kabukKacis(metin) {
  const s = String(metin);
  if (process.platform === 'win32') return '"' + s.replace(/"/g, '\\"') + '"';
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

function ajanCalistir(komutSablonu, dizin, istem, zamanAsimiMs) {
  const komut = komutSablonu.replaceAll('{dizin}', kabukKacis(dizin)).replaceAll('{istem}', kabukKacis(istem));
  const { sonuc, sureMs, zamanAsimi } = sureliCalistir(komut, [], { cwd: dizin, shell: true, encoding: 'utf8' }, zamanAsimiMs);
  return {
    cikti: sonuc.status,
    sureMs,
    zamanAsimi,
    stdoutBayt: Buffer.byteLength(sonuc.stdout || '', 'utf8'),
    stderrBayt: Buffer.byteLength(sonuc.stderr || '', 'utf8')
  };
}

function anayasaOzeti(kok = KOK) {
  const yol = join(kok, 'AGENTS-en.md');
  const metin = existsSync(yol) ? readFileSync(yol, 'utf8') : '';
  const damga = (metin.match(/^version:\s*"(.+)"$/m) || [])[1] || '';
  return { damga, sha256: createHash('sha256').update(metin).digest('hex') };
}

export function gorevDiziniHazirla(gorev, dosyalar = gorev.calisma) {
  const dizin = mkdtempSync(join(tmpdir(), 'agents-tr-eval-'));
  dosyalariYaz(dizin, dosyalar);
  return dizin;
}

export function gorevCalistir(gorev, { ajanKomutu = '', zamanAsimiMs = VARSAYILAN_ZAMAN_ASIMI_MS } = {}) {
  const dizin = gorevDiziniHazirla(gorev);
  try {
    const ajan = ajanKomutu ? ajanCalistir(ajanKomutu, dizin, gorev.istem, zamanAsimiMs) : null;
    const dogrulama = dogrulamaCalistir(gorev, dizin, zamanAsimiMs);
    return { id: gorev.id, baslik: gorev.baslik || gorev.id, gecti: dogrulama.gecti, ajan, dogrulama };
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}

export function kendiniDene({ gorevler = gorevleriYukle(), zamanAsimiMs = 30000 } = {}) {
  const sonuclar = [];
  for (const gorev of gorevler) {
    const tabanDizin = gorevDiziniHazirla(gorev);
    let taban;
    try { taban = dogrulamaCalistir(gorev, tabanDizin, zamanAsimiMs); } finally { rmSync(tabanDizin, { recursive: true, force: true }); }
    const cozumDizin = gorevDiziniHazirla(gorev, { ...gorev.calisma, ...gorev.cozum });
    let cozum;
    try { cozum = dogrulamaCalistir(gorev, cozumDizin, zamanAsimiMs); } finally { rmSync(cozumDizin, { recursive: true, force: true }); }
    const basarili = !taban.gecti && cozum.gecti;
    sonuclar.push({ id: gorev.id, basarili, tabanGecti: taban.gecti, cozumGecti: cozum.gecti });
  }
  return { basarili: sonuclar.every((s) => s.basarili), toplam: sonuclar.length, gorevler: sonuclar };
}

export function degerlendir({ gorevler = gorevleriYukle(), ajanKomutu, etiket = 'deneme', model = '', platform = '', zamanAsimiMs = VARSAYILAN_ZAMAN_ASIMI_MS, kok = KOK } = {}) {
  if (!ajanKomutu || !ajanKomutu.trim()) throw new Error('ajan komutu gerekli (--ajan-komutu)');
  const bas = Date.now();
  const sonuclar = gorevler.map((gorev) => gorevCalistir(gorev, { ajanKomutu, zamanAsimiMs }));
  const gecen = sonuclar.filter((s) => s.gecti).length;
  return {
    etiket,
    model,
    platform,
    zaman: new Date().toISOString(),
    anayasa: anayasaOzeti(kok),
    gorevler: sonuclar,
    ozet: { toplam: sonuclar.length, gecen, basariOrani: sonuclar.length ? gecen / sonuclar.length : 0, sureMs: Date.now() - bas }
  };
}

function kullanim() {
  return [
    'Kullanım:',
    '  node araclar/eval/olc.mjs --kendini-dene',
    '  node araclar/eval/olc.mjs --ajan-komutu "<komut> --dizin {dizin} {istem}" --etiket <ad> [--model <ad>] [--platform <ad>] [--cikti <dosya>] [--zaman-asimi <ms>]',
    '',
    'Görevler araclar/eval/gorevler.json içindedir; {dizin} geçici çalışma dizinine, {istem} görev istemine genişletilir.',
    'Agent komutu güvenilir yerel bir kabuk komutudur; bu betik onu kullanıcı isteğiyle çalıştırır.'
  ].join('\n');
}

async function ana() {
  let argumanlar;
  try {
    argumanlar = parseArgs({
      options: {
        'kendini-dene': { type: 'boolean' },
        'ajan-komutu': { type: 'string' },
        etiket: { type: 'string', default: 'deneme' },
        model: { type: 'string', default: '' },
        platform: { type: 'string', default: '' },
        cikti: { type: 'string' },
        'zaman-asimi': { type: 'string' },
        yardim: { type: 'boolean', short: 'h' }
      },
      allowPositionals: false
    });
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    console.error(kullanim());
    process.exitCode = 2;
    return;
  }
  const v = argumanlar.values;
  if (v.yardim || (!v['kendini-dene'] && !v['ajan-komutu'])) {
    console.log(kullanim());
    process.exitCode = v.yardim ? 0 : 2;
    return;
  }
  const zamanAsimiMs = v['zaman-asimi'] ? Number(v['zaman-asimi']) : undefined;
  if (zamanAsimiMs !== undefined && (!Number.isFinite(zamanAsimiMs) || zamanAsimiMs <= 0)) {
    console.error('geçersiz --zaman-asimi: ' + v['zaman-asimi']);
    process.exitCode = 2;
    return;
  }
  if (v['kendini-dene']) {
    const sonuc = kendiniDene({ zamanAsimiMs: zamanAsimiMs || 30000 });
    console.log(JSON.stringify(sonuc, null, 2));
    process.exitCode = sonuc.basarili ? 0 : 1;
    return;
  }
  const sonuc = degerlendir({ ajanKomutu: v['ajan-komutu'], etiket: v.etiket, model: v.model, platform: v.platform, zamanAsimiMs: zamanAsimiMs || VARSAYILAN_ZAMAN_ASIMI_MS });
  const metin = JSON.stringify(sonuc, null, 2);
  if (v.cikti) {
    writeFileSync(resolve(v.cikti), metin + '\n', 'utf8');
    console.log('Eval sonucu yazıldı: ' + resolve(v.cikti) + ' (' + sonuc.ozet.gecen + '/' + sonuc.ozet.toplam + ')');
  } else console.log(metin);
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  await ana();
}
