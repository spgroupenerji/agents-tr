import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { damgaUret } from './surum.mjs';
import { SERENA_ZORUNLU_HARICLER, projeDilTaramasi } from './yerel/serena-sabitleri.mjs';

export { SERENA_ZORUNLU_HARICLER };
// Dil verilmezse hiçbir sunucu zorlanmaz: typescript yalnız TS/JS uzantısı algılanınca seçilir, bilinmeyen dile yanlış sunucu yazılmaz.
export const VARSAYILAN_DILLER = Object.freeze([]);
export const YEDEK_DESENI = /^project\.yml\.yedek-/;

const KULLANIM = 'Kullanım: node araclar/serena-proje.mjs [--proje <dizin>] [--kuru-calisma] [--json]';

function listeAyristir(ham) {
  let deger = String(ham || '').trim();
  if (!deger) return [];
  if (deger.startsWith('[')) {
    const kapan = deger.lastIndexOf(']');
    deger = kapan > 0 ? deger.slice(1, kapan) : deger.slice(1);
  }
  return deger.split(',')
    .map((parca) => parca.replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '').trim())
    .filter(Boolean);
}

function satirDegeri(satir) {
  return satir.replace(/^\s*-\s*/, '').replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '').trim();
}

function bolumBul(satirlar, anahtar) {
  const kali = new RegExp('^' + anahtar + ':\\s*(.*)$');
  const bas = satirlar.findIndex((satir) => kali.test(satir));
  if (bas < 0) return null;
  const ham = satirlar[bas].match(kali)[1];
  if (ham.trim()) return { bas, bitis: bas + 1, degerler: listeAyristir(ham), satirIci: true };
  const degerler = [];
  let i = bas + 1;
  while (i < satirlar.length && /^\s*-\s*/.test(satirlar[i])) {
    degerler.push(satirDegeri(satirlar[i]));
    i++;
  }
  return { bas, bitis: i, degerler: degerler.filter(Boolean), satirIci: false };
}

function listeBolumuGuncelle(metin, anahtar, zorunlular, { oneKosul = false } = {}) {
  const satirlar = metin.split('\n');
  const bolum = bolumBul(satirlar, anahtar);
  const mevcut = bolum ? [...new Set(bolum.degerler)] : [];
  const eksik = zorunlular.filter((deger) => !mevcut.includes(deger));
  if (bolum && !eksik.length && (zorunlular.length || bolum.satirIci)) return { metin, degisti: false };
  const birlesik = oneKosul
    ? [...new Set([...zorunlular, ...mevcut.filter((deger) => !zorunlular.includes(deger))])]
    : [...new Set([...mevcut, ...eksik])];
  // Boş liste `[]` olarak yazılır: Serena alanı zorunlu tutar, null ise project.yml yüklenmez.
  const blok = birlesik.length ? [anahtar + ':', ...birlesik.map((deger) => '- ' + deger)] : [anahtar + ': []'];
  if (!bolum) {
    const taban = metin && !metin.endsWith('\n') ? metin + '\n' : metin;
    const ayrac = taban && !taban.endsWith('\n\n') ? '\n' : '';
    return { metin: taban + ayrac + blok.join('\n') + '\n', degisti: true };
  }
  const yeni = [...satirlar.slice(0, bolum.bas), ...blok, ...satirlar.slice(bolum.bitis)];
  return { metin: yeni.join('\n'), degisti: true };
}

export function serenaProjeGuncelle(mevcutMetin, { projeAdi, diller = VARSAYILAN_DILLER, haricler = SERENA_ZORUNLU_HARICLER } = {}) {
  let metin = String(mevcutMetin || '').replace(/\r\n?/g, '\n');
  let degisti = false;
  if (!/^project_name:/m.test(metin)) {
    const ad = projeAdi || 'proje';
    metin = 'project_name: ' + JSON.stringify(ad) + '\n' + metin;
    degisti = true;
  }
  let sonuc = listeBolumuGuncelle(metin, 'language_servers', diller);
  metin = sonuc.metin;
  degisti = degisti || sonuc.degisti;
  sonuc = listeBolumuGuncelle(metin, 'excluded_tools', haricler, { oneKosul: true });
  metin = sonuc.metin;
  degisti = degisti || sonuc.degisti;
  return { metin, degisti };
}

function yedekKirp(dizin) {
  const adaylar = fs.readdirSync(dizin)
    .filter((ad) => YEDEK_DESENI.test(ad))
    .map((ad) => {
      const yol = path.join(dizin, ad);
      return { ad, yol, zaman: fs.statSync(yol).mtimeMs };
    })
    .sort((a, b) => b.zaman - a.zaman || a.ad.localeCompare(b.ad));
  for (const aday of adaylar.slice(2)) fs.rmSync(aday.yol, { force: true });
}

function memoriesTemizle(kok) {
  const hedef = path.join(kok, '.serena', 'memories');
  if (!fs.existsSync(hedef)) return false;
  const bilgi = fs.lstatSync(hedef);
  if (bilgi.isDirectory()) fs.rmSync(hedef, { recursive: true, force: true });
  else fs.unlinkSync(hedef);
  return true;
}

export function serenaProjeUygula({ proje = process.cwd(), diller, haricler = SERENA_ZORUNLU_HARICLER, kuruCalisma = false, yedekAl = true } = {}) {
  const kok = path.resolve(proje);
  if (!fs.existsSync(kok) || !fs.statSync(kok).isDirectory()) throw new Error('Proje dizini bulunamadı: ' + kok);
  const serenaDizini = path.join(kok, '.serena');
  const dosya = path.join(serenaDizini, 'project.yml');
  const mevcutVar = fs.existsSync(dosya);
  const mevcut = mevcutVar ? fs.readFileSync(dosya, 'utf8') : '';
  const taban = mevcutVar ? mevcut : 'project_name: ' + JSON.stringify(path.basename(kok)) + '\nencoding: "utf-8"\n';
  const tarama = diller ? { diller, kesildi: false } : projeDilTaramasi(kok);
  const seciliDiller = tarama.diller;
  const sonuc = serenaProjeGuncelle(taban, { projeAdi: path.basename(kok), diller: seciliDiller, haricler });
  const memoriesVar = fs.existsSync(path.join(serenaDizini, 'memories'));
  let yedek = '';
  if (sonuc.degisti && !kuruCalisma) {
    fs.mkdirSync(serenaDizini, { recursive: true });
    if (mevcutVar && yedekAl) {
      yedek = path.join(serenaDizini, 'project.yml.yedek-' + damgaUret() + '-' + process.pid);
      fs.writeFileSync(yedek, mevcut, 'utf8');
      yedekKirp(serenaDizini);
    }
    fs.writeFileSync(dosya, sonuc.metin, 'utf8');
  }
  const memoriesSilindi = memoriesVar && !kuruCalisma ? memoriesTemizle(kok) : false;
  return {
    proje: kok,
    dosya,
    mevcutVar,
    degisti: sonuc.degisti,
    kuruCalisma,
    yedek,
    memoriesSilindi,
    memoriesSilinecek: memoriesVar && Boolean(kuruCalisma),
    diller: seciliDiller,
    algilanamadi: !diller && !seciliDiller.length,
    taramaKesildi: tarama.kesildi
  };
}

function yazdir(sonuc, json) {
  if (json) {
    process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
    return;
  }
  const durum = sonuc.kuruCalisma
    ? (sonuc.degisti ? 'değişiklik gerekli (kuru çalışma)' : 'değişiklik yok (kuru çalışma)')
    : (sonuc.degisti ? 'güncellendi' : 'değişiklik yok');
  process.stdout.write('Serena proje yapılandırması: ' + sonuc.dosya + ' — ' + durum + '\n');
  if (sonuc.algilanamadi) process.stdout.write('Uyarı: proje dil sunucusu algılanamadı; typescript varsayılanı yazılmadı (language_servers boş bırakılır, mevcut değerler korunur)\n');
  if (sonuc.taramaKesildi) process.stdout.write('Uyarı: dil taraması sınırlandı (4000 dosya / 2000 klasör); dil listesi eksik olabilir\n');
  if (sonuc.yedek) process.stdout.write('Yedek: ' + sonuc.yedek + '\n');
  if (sonuc.memoriesSilindi) process.stdout.write('Temizlendi: ' + path.join(sonuc.proje, '.serena', 'memories') + '\n');
  if (sonuc.memoriesSilinecek) process.stdout.write('Temizlenecek: ' + path.join(sonuc.proje, '.serena', 'memories') + '\n');
}

function ana() {
  let degerler;
  try {
    ({ values: degerler } = parseArgs({
      options: {
        proje: { type: 'string' },
        'kuru-calisma': { type: 'boolean' },
        json: { type: 'boolean' }
      }
    }));
  } catch (hata) {
    process.stderr.write('Kullanım hatası: ' + hata.message + '\n' + KULLANIM + '\n');
    process.exit(2);
  }
  try {
    const sonuc = serenaProjeUygula({
      proje: degerler.proje ? path.resolve(degerler.proje) : process.cwd(),
      kuruCalisma: degerler['kuru-calisma'] === true
    });
    yazdir(sonuc, degerler.json === true);
  } catch (hata) {
    process.stderr.write('Hata: ' + (hata instanceof Error ? hata.message : String(hata)) + '\n');
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) ana();
