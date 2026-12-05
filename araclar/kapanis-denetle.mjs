#!/usr/bin/env node
// Kapanış denetçisi: Antigravity Stop kancasında son model raporunu §2.8 biçimine göre denetler.
// Yalnız yapı denetlenir; görev yargısı ve içerik doğruluğu ajandadır. Rapor metni loglanmaz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KARMA_ESIK = 10;
export const SATIR_SINIRI = 12;
export const TABLO_SATIR_SINIRI = 8;
export const KAPANIS_LOG = path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'kapanis-denetle.jsonl');
export const BOLUMLER = Object.freeze([
  ['nasıl geldim', 'how i got here'],
  ['ters giden', 'what went wrong'],
  ['hedef bitti mi', 'goal met'],
  ['sizden beklenen', 'what i need from you']
]);

function kucult(metin) {
  return String(metin || '').toLowerCase();
}

// Tablo dışındaki boş olmayan satırları sayar; tablo satırları ve toplam satırı 12 satır sınırına girmez.
export function saySatir(metin) {
  return String(metin || '').split(/\r?\n/).filter((satir) => {
    const t = satir.trim();
    if (!t) return false;
    if (t.startsWith('|')) return false;
    if (/^\*{0,2}(toplam|totals?)\b/i.test(t)) return false;
    return true;
  }).length;
}

// Ölçüm tablosunun başlığını, veri satırlarını ve altındaki toplam satırını arar; tablo yoksa da rapor geçerlidir.
export function tabloDenetle(metin) {
  const satirlar = String(metin || '').split(/\r?\n/);
  const bas = satirlar.findIndex((satir) => /\|/.test(satir) && (
    (/araç/i.test(satir) && /çağrı/i.test(satir) && /tespit/i.test(satir)) ||
    (/tool/i.test(satir) && /calls?/i.test(satir) && /finding/i.test(satir))
  ));
  if (bas < 0) return { var: false, toplam: false, satir: 0 };
  let toplam = false;
  let veri = 0;
  let i = bas + 2;
  for (; i < satirlar.length; i++) {
    const s = satirlar[i].trim();
    if (!s.startsWith('|')) break;
    if (/(toplam|totals?)/i.test(s)) { toplam = true; break; }
    veri++;
  }
  if (!toplam && i < satirlar.length && /^\*{0,2}(toplam|totals?)\b/i.test(satirlar[i].trim())) toplam = true;
  return { var: true, toplam, satir: veri };
}

// Bölüm başlığı satır başında mı: satır içi kalın başlık §2.8 biçimine uymaz.
export function baslikSatirBasinda(metin, anahtarlar) {
  return String(metin || '').split(/\r?\n/).some((satir) => {
    const temiz = satir.trim().replace(/^[^a-zçğıöşü]+/i, '').toLowerCase();
    return anahtarlar.some((anahtar) => temiz.startsWith(anahtar));
  });
}

// Son model raporunu dört bölümün varlığı, sırası, tablo toplamı ve satır sınırıyla denetler.
export function raporDenetle(metin) {
  const kucuk = kucult(metin);
  const nedenler = [];
  const konumlar = [];
  for (const [tr, en] of BOLUMLER) {
    let konum = kucuk.indexOf(tr);
    if (konum < 0) konum = kucuk.indexOf(en);
    if (konum < 0) nedenler.push('eksik bölüm: ' + tr);
    else {
      konumlar.push(konum);
      if (!baslikSatirBasinda(metin, [tr, en])) nedenler.push('bölüm başlığı satır başında değil: ' + tr);
    }
  }
  if (konumlar.length === BOLUMLER.length && konumlar.some((k, i) => i > 0 && k <= konumlar[i - 1])) {
    nedenler.push('bölüm sırası yanlış');
  }
  const tablo = tabloDenetle(metin);
  if (tablo.var && !tablo.toplam) nedenler.push('ölçüm tablosunda toplam satırı yok');
  if (tablo.var && tablo.satir > TABLO_SATIR_SINIRI) nedenler.push('ölçüm tablosu ' + TABLO_SATIR_SINIRI + ' satırı aşıyor');
  const satir = saySatir(metin);
  if (satir > SATIR_SINIRI) nedenler.push('tablo dışı ' + satir + ' satır (sınır ' + SATIR_SINIRI + ')');
  return { gecerli: nedenler.length === 0, nedenler, satir, tablo };
}

// Antigravity transcript.jsonl içinden son boş olmayan model raporunu okur; bulunamazsa null.
export function sonRaporuBul(transcriptYolu) {
  if (!transcriptYolu || !fs.existsSync(transcriptYolu)) return null;
  let metin;
  try { metin = fs.readFileSync(transcriptYolu, 'utf8'); } catch { return null; }
  const satirlar = metin.split(/\r?\n/);
  for (let i = satirlar.length - 1; i >= 0; i--) {
    if (!satirlar[i].trim()) continue;
    let kayit;
    try { kayit = JSON.parse(satirlar[i]); } catch { continue; }
    if (kayit && kayit.type === 'PLANNER_RESPONSE' && kayit.source === 'MODEL' && typeof kayit.content === 'string' && kayit.content.trim()) {
      return kayit.content;
    }
  }
  return null;
}

export function nedenMetni(denetim) {
  return 'Kapanış raporu §2.8 biçiminde değil (' + denetim.nedenler.join('; ') + '). Şu sırayla ve en çok 12 satırda yeniden yaz: ' +
    '**Nasıl geldim?** (tek cümle; ölçüm varsa Araç|Çağrı|Tespit tablosu + Toplam satırı), **Ters giden**, ' +
    '**Hedef bitti mi?** (Evet/Kısmen/Hayır; eksik madde varsa Kısmen), **Sizden beklenen** (yoksa `Yok`). ' +
    'Her başlık kendi satırında başlasın; satır içi başlık kullanılmasın. Tablo dışındaki satırlar 12\'yi aşmasın.';
}

// Stop girdisinden karar üretir: basit oturum, devam eden tur ve okunamayan transcript durdurulmaz.
export function kararVer(girdi, { oku = sonRaporuBul, esik = KARMA_ESIK } = {}) {
  if (!girdi || (girdi.hookEventName && girdi.hookEventName !== 'Stop')) return { karar: 'allow' };
  if (girdi.continuationActive === true) return { karar: 'allow' };
  if (!Number.isFinite(Number(girdi.executionNum)) || Number(girdi.executionNum) < esik) return { karar: 'allow' };
  const metin = oku(girdi.transcriptPath);
  if (!metin) return { karar: 'allow' };
  const denetim = raporDenetle(metin);
  if (denetim.gecerli) return { karar: 'allow', denetim };
  return { karar: 'continue', reason: nedenMetni(denetim), denetim };
}

function logla(girdi, sonuc) {
  try {
    fs.mkdirSync(path.dirname(KAPANIS_LOG), { recursive: true });
    fs.appendFileSync(KAPANIS_LOG, JSON.stringify({
      zaman: new Date().toISOString(),
      kaynak: 'stop-hook',
      oturum: girdi.conversationId || '',
      model: girdi.modelName || '',
      executionNum: Number(girdi.executionNum) || 0,
      karar: sonuc.karar,
      nedenler: (sonuc.denetim && sonuc.denetim.nedenler) || [],
      satir: sonuc.denetim ? sonuc.denetim.satir : 0,
      tablo: sonuc.denetim ? sonuc.denetim.tablo.var : false
    }) + '\n');
  } catch {
    // Log yazılamaması kapanış kararını düşürmez.
  }
}

async function main() {
  let girdi = {};
  try { girdi = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { console.log(JSON.stringify({ decision: 'allow' })); return; }
  const sonuc = kararVer(girdi);
  logla(girdi, sonuc);
  console.log(JSON.stringify(sonuc.karar === 'continue' ? { decision: 'continue', reason: sonuc.reason } : { decision: 'allow' }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
