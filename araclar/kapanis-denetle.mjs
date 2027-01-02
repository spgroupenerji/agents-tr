#!/usr/bin/env node
// Kapanış denetçisi: Antigravity Stop kancasında son model raporunu §2.8 biçimine göre denetler.
// Yalnız yapı denetlenir; görev yargısı ve içerik doğruluğu ajandadır. Rapor metni loglanmaz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KARMA_ESIK = 10;
export const MAKS_CONTINUE = 2;
export const KAPANIS_DURUM = path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'kapanis-durum.json');
export const SATIR_SINIRI = 12;
export const TABLO_SATIR_SINIRI = 8;
export const KAPANIS_LOG = path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'kapanis-denetle.jsonl');
export const BOLUMLER = Object.freeze([
  'nasıl geldim',
  'ters giden',
  'hedef bitti mi',
  'sizden beklenen'
]);
const TABLO_BASLIGI = 'araç|çağrı|tespit';
const TOPLAM_SATIRI = /^\|\s*\*{0,2}toplam\*{0,2}\s*\|/i;
const TOPLAM_BASLANGICI = /^\*{0,2}toplam\b/i;
const TOPLAM_METNI = /^\*{0,2}toplam\*{0,2}\s*:?\s*\*{0,2}\s*(\d+)/i;
const HEDEF_YANITI = /^[^a-zçğıöşü]*hedef bitti mi\??[^a-zçğıöşü]*(evet|kısmen|hayır)\b/i;
export const KURULUM_BOLUMU = 'araç/kurulum';
const FIRSAT_ANAHTARI = 'fırsat';

function kucult(metin) {
  return String(metin || '').toLowerCase();
}

function baslikTemizle(satir) {
  return satir.trim().replace(/^[^a-zçğıöşü]+/i, '').toLowerCase();
}

function hucreler(satir) {
  return satir.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((h) => h.trim().replace(/\*/g, '').toLowerCase());
}

function ayracSatiriMi(satir) {
  return satir.trim().startsWith('|') && hucreler(satir).every((h) => /^:?-+:?$/.test(h));
}

function listeOnusuz(satir) {
  return satir.trim().replace(/^(?:[-*+]\s+)+/, '');
}

function toplamSatiriMi(satir) {
  const t = satir.trim();
  if (t.startsWith('|')) return TOPLAM_SATIRI.test(t);
  return TOPLAM_BASLANGICI.test(listeOnusuz(satir));
}

function toplamSayisi(satir) {
  const t = listeOnusuz(satir);
  if (t.startsWith('|')) {
    for (const c of hucreler(t).slice(1)) {
      const m = c.match(/\d+/);
      if (m) return Number(m[0]);
    }
    return null;
  }
  const m = t.match(TOPLAM_METNI);
  return m ? Number(m[1]) : null;
}

function digerDokumuToplami(tespit) {
  const parcalar = String(tespit || '').split(/[;,]\s*/).map((p) => p.trim()).filter(Boolean);
  if (!parcalar.length) return null;
  let toplam = 0;
  for (const p of parcalar) {
    const m = p.match(/^(.+?)\s+\(?(\d+)\)?$/);
    if (!m) return null;
    toplam += Number(m[2]);
  }
  return toplam;
}

function raporOncesiSatirTuru(satir) {
  const t = satir.trim();
  if (!t) return 'bos';
  if (baslikTemizle(satir).startsWith('uyarı')) return 'yardimci';
  if (toplamSatiriMi(satir)) return 'toplam';
  if (!t.startsWith('|')) return 'diger';
  return ayracSatiriMi(satir) ? 'ayrac' : 'tablo';
}

function ustTabloBul(satirlar, bas) {
  let j = bas - 1;
  let enUst = bas;
  let tabloVar = false;
  let toplamVar = false;
  let tabloBasligi = null;
  while (j >= 0) {
    const tur = raporOncesiSatirTuru(satirlar[j]);
    if (tur === 'bos' || tur === 'yardimci') { j--; continue; }
    if (tur === 'toplam') { toplamVar = true; enUst = j; j--; continue; }
    if (tur === 'diger') {
      if (toplamVar && j - 1 >= 0 && satirlar[j - 1].trim().startsWith('|')) { j--; continue; }
      break;
    }
    tabloVar = true;
    enUst = j;
    if (tur === 'tablo') { j--; continue; }
    if (j - 1 >= 0 && satirlar[j - 1].trim().startsWith('|')) {
      tabloBasligi = hucreler(satirlar[j - 1]).join('|');
      enUst = j - 1;
      j -= 2;
    } else {
      j--;
    }
    break;
  }
  if (tabloVar && tabloBasligi !== null && (toplamVar || tabloBasligi === TABLO_BASLIGI)) return enUst;
  return bas;
}

function blokBaslangici(satirlar, bas) {
  let j = bas - 1;
  while (j >= 0 && !satirlar[j].trim()) j--;
  if (j >= 0 && baslikTemizle(satirlar[j]).startsWith(KURULUM_BOLUMU)) return ustTabloBul(satirlar, j);
  return ustTabloBul(satirlar, bas);
}

// Kapanış bloğu, rapor başlıkları arasında yalnız ölçüm tablosu/boş/toplam satırı bulunan son bölümden başlar; önceki analiz gövdesi sayım dışı kalır.
function raporSatiriMi(satir) {
  const t = satir.trim();
  return !t || t.startsWith('|') || toplamSatiriMi(satir) || baslikTemizle(t).startsWith(KURULUM_BOLUMU);
}
function kapanisBloguMetni(metin) {
  const satirlar = String(metin || '').split(/\r?\n/);
  const basliklar = [];
  for (let i = 0; i < satirlar.length; i++) {
    const temiz = baslikTemizle(satirlar[i]);
    const anahtar = BOLUMLER.find((b) => temiz.startsWith(b));
    if (anahtar) basliklar.push({ i, anahtar });
  }
  if (!basliklar.length) return satirlar.join('\n');
  const aralikRaporMu = (bas, son) => satirlar.slice(bas, son).every(raporSatiriMi);
  const aralikKapanisMi = (bas, son) => {
    const arada = satirlar.slice(bas, son);
    return arada.every(raporSatiriMi) || arada.some((s) => s.trim().startsWith('|'));
  };
  for (let k = basliklar.length - 1; k >= 0; k--) {
    if (basliklar[k].anahtar !== 'nasıl geldim') continue;
    const sonraki = basliklar.slice(k + 1).find((x) => x.anahtar !== 'nasıl geldim');
    if (sonraki && !aralikKapanisMi(basliklar[k].i + 1, sonraki.i)) continue;
    let bas = basliklar[k].i;
    for (let j = k - 1; j >= 0; j--) {
      if (!aralikRaporMu(basliklar[j].i + 1, bas)) break;
      bas = basliklar[j].i;
    }
    bas = blokBaslangici(satirlar, bas);
    return satirlar.slice(bas).join('\n');
  }
  let bas = basliklar[basliklar.length - 1].i;
  for (let k = basliklar.length - 1; k > 0; k--) {
    if (!aralikRaporMu(basliklar[k - 1].i + 1, bas)) break;
    bas = basliklar[k - 1].i;
  }
  return satirlar.slice(bas).join('\n');
}

// Tablo dışındaki boş olmayan satırları sayar; tablo satırları ve toplam satırı 12 satır sınırına girmez.
export function saySatir(metin) {
  return kapanisBloguMetni(metin).split(/\r?\n/).filter((satir) => {
    const t = satir.trim();
    if (!t) return false;
    if (t.startsWith('|')) return false;
    if (toplamSatiriMi(t)) return false;
    return true;
  }).length;
}

function tabloVeriSatiriCoz(satir) {
  const h = hucreler(satir);
  const cagriSayisi = [...(h[1] || '').matchAll(/\d+/g)].reduce((t, m) => t + Number(m[0]), 0);
  const diger = (h[0] || '') === 'diğer' ? { cagri: cagriSayisi, tespitToplami: digerDokumuToplami(h[2] || '') } : null;
  return { cagriSayisi, diger };
}

function toplamMetniBul(satirlar, i) {
  const sonraki = i < satirlar.length && !satirlar[i].trim() ? i + 1 : i;
  if (sonraki >= satirlar.length || !toplamSatiriMi(satirlar[sonraki])) return null;
  return satirlar[sonraki].trim();
}

// Tabloyu başlığından bağımsız bulur (başlık + ayraç satırı); başlığı, veri satırlarını ve altındaki toplam satırını denetler; tablo yoksa rapor geçerlidir.
export function tabloDenetle(metin) {
  const satirlar = kapanisBloguMetni(metin).split(/\r?\n/);
  const bas = satirlar.findIndex((satir, i) => i + 1 < satirlar.length && satir.trim().startsWith('|') && ayracSatiriMi(satirlar[i + 1]));
  if (bas < 0) return { var: false, toplam: false, satir: 0, baslik: false, ilkSatir: false, satirToplami: 0, toplamCagri: null, diger: null };
  let toplam = false;
  let veri = 0;
  let satirToplami = 0;
  let diger = null;
  let toplamSatiri = null;
  let i = bas + 2;
  for (; i < satirlar.length; i++) {
    const s = satirlar[i].trim();
    if (!s.startsWith('|')) break;
    if (TOPLAM_SATIRI.test(s)) { toplam = true; toplamSatiri = s; break; }
    veri++;
    const cozum = tabloVeriSatiriCoz(s);
    satirToplami += cozum.cagriSayisi;
    if (cozum.diger) diger = cozum.diger;
  }
  if (!toplam) {
    toplamSatiri = toplamMetniBul(satirlar, i);
    toplam = toplamSatiri !== null;
  }
  const baslik = hucreler(satirlar[bas]).join('|') === TABLO_BASLIGI;
  const ilkSatir = satirlar.findIndex((s) => s.trim()) === bas;
  return { var: true, toplam, satir: veri, baslik, ilkSatir, satirToplami, toplamCagri: toplamSatiri ? toplamSayisi(toplamSatiri) : null, diger };
}

// Bölüm başlığı satır başında mı: satır içi kalın başlık §2.8 biçimine uymaz.
export function baslikSatirBasinda(metin, anahtarlar) {
  return String(metin || '').split(/\r?\n/).some((satir) => {
    const temiz = satir.trim().replace(/^[^a-zçğıöşü]+/i, '').toLowerCase();
    return anahtarlar.some((anahtar) => temiz.startsWith(anahtar));
  });
}

function bolumKonumlari(satirlar, kucuk) {
  const konum = (anahtar) => satirlar.findIndex((satir) => baslikTemizle(satir).startsWith(anahtar));
  const nedenler = [];
  const konumlar = [];
  for (const tr of BOLUMLER) {
    const k = konum(tr);
    if (k >= 0) { konumlar.push(k); continue; }
    if (!kucuk.includes(tr)) { nedenler.push('eksik bölüm: ' + tr); continue; }
    nedenler.push('bölüm başlığı satır başında değil: ' + tr);
    konumlar.push(satirlar.findIndex((satir) => kucult(satir).includes(tr)));
  }
  if (konumlar.length === BOLUMLER.length && konumlar.some((k, i) => i > 0 && k < konumlar[i - 1])) nedenler.push('bölüm sırası yanlış');
  return { konum, nedenler };
}

function firsatSiraNedenleri(satirlar, sizdenKonum) {
  const firsatKonumlari = satirlar.map((s, i) => (baslikTemizle(s).startsWith(FIRSAT_ANAHTARI) ? i : -1)).filter((i) => i >= 0);
  if (sizdenKonum >= 0 && firsatKonumlari.some((i) => i < sizdenKonum)) return ['bölüm sırası yanlış: fırsat satırları sizden beklenen sonrasında olmalı'];
  return [];
}

function tabloNedenleri(tablo) {
  if (!tablo.var) return [];
  const nedenler = [];
  if (!tablo.baslik) nedenler.push('ölçüm tablosu başlığı "Araç | Çağrı | Tespit" değil');
  if (!tablo.ilkSatir) nedenler.push('ölçüm tablosu raporun ilk satırı değil');
  if (!tablo.toplam) nedenler.push('ölçüm tablosunda toplam satırı yok');
  if (tablo.toplam && tablo.toplamCagri === null) nedenler.push('Toplam satırında araç çağrısı sayısı yok');
  if (tablo.toplam && tablo.toplamCagri !== null && tablo.satirToplami !== tablo.toplamCagri) {
    nedenler.push('ölçüm tablosu satır toplamı ' + tablo.satirToplami + ', Toplam ' + tablo.toplamCagri + ' uyuşmuyor');
  }
  if (tablo.diger && tablo.diger.cagri > 0 && tablo.diger.tespitToplami === null) nedenler.push('Diğer satırı araç dökümü yok');
  if (tablo.diger && tablo.diger.tespitToplami !== null && tablo.diger.tespitToplami !== tablo.diger.cagri) {
    nedenler.push('Diğer satırı toplamı ' + tablo.diger.tespitToplami + ', satır çağrısı ' + tablo.diger.cagri + ' uyuşmuyor');
  }
  if (tablo.satir > TABLO_SATIR_SINIRI) nedenler.push('ölçüm tablosu ' + TABLO_SATIR_SINIRI + ' satırı aşıyor');
  return nedenler;
}

// Son model raporunu ölçüm tablosu (ilk satır), araç/kurulum, dört bölüm, satır toplamı ve satır sınırıyla denetler.
export function raporDenetle(metin) {
  const blok = kapanisBloguMetni(metin);
  const kucuk = kucult(blok);
  const satirlar = blok.split(/\r?\n/);
  const { konum, nedenler } = bolumKonumlari(satirlar, kucuk);
  const kurulumKonum = konum(KURULUM_BOLUMU);
  if (kurulumKonum < 0) {
    nedenler.push(kucuk.includes(KURULUM_BOLUMU) ? 'bölüm başlığı satır başında değil: ' + KURULUM_BOLUMU : 'eksik bölüm: ' + KURULUM_BOLUMU);
  } else {
    const nasilKonum = konum('nasıl geldim');
    if (nasilKonum >= 0 && kurulumKonum > nasilKonum) nedenler.push('bölüm sırası yanlış: araç/kurulum nasıl geldim öncesinde olmalı');
  }
  nedenler.push(...firsatSiraNedenleri(satirlar, konum('sizden beklenen')));
  const hedefSatiri = konum('hedef bitti mi');
  if (hedefSatiri >= 0 && !HEDEF_YANITI.test(satirlar[hedefSatiri].trim())) nedenler.push('hedef yanıtı Evet, Kısmen ya da Hayır olmalı');
  const tablo = tabloDenetle(blok);
  nedenler.push(...tabloNedenleri(tablo));
  const satir = saySatir(blok);
  if (satir > SATIR_SINIRI) nedenler.push('tablo dışı ' + satir + ' satır (sınır ' + SATIR_SINIRI + ')');
  return { gecerli: nedenler.length === 0, nedenler, satir, tablo };
}

export const TRANSCRIPT_SON_BAYT = 2 * 1024 * 1024;

function transcriptKuyruguOku(transcriptYolu) {
  if (!transcriptYolu || !fs.existsSync(transcriptYolu)) return null;
  try {
    // Sondan sınırlı pencere: tüm transcript belleğe alınmaz.
    const fd = fs.openSync(transcriptYolu, 'r');
    try {
      const boyut = fs.fstatSync(fd).size;
      const baslangic = Math.max(0, boyut - TRANSCRIPT_SON_BAYT);
      const tampon = Buffer.alloc(boyut - baslangic);
      if (tampon.length) fs.readSync(fd, tampon, 0, tampon.length, baslangic);
      let metin = tampon.toString('utf8');
      if (baslangic > 0) {
        const ilkSatirSonu = metin.indexOf('\n');
        if (ilkSatirSonu >= 0) metin = metin.slice(ilkSatirSonu + 1);
      }
      return metin;
    } finally { fs.closeSync(fd); }
  } catch { return null; }
}

// Antigravity transcript.jsonl içinden EN YENİ model kaydını ya da ZCode Stop mesajını okur.
// En yeni kayıt boşsa eski kayda DÜŞMEZ (null döner, allow): boş yanıt üstünde eski geçersiz raporu denetleyip sonsuz continue üretmez.
export function sonRaporuBul(transcriptYolu) {
  const metin = transcriptKuyruguOku(transcriptYolu);
  if (!metin) return null;
  const satirlar = metin.split(/\r?\n/);
  for (let i = satirlar.length - 1; i >= 0; i--) {
    if (!satirlar[i].trim()) continue;
    let kayit;
    try { kayit = JSON.parse(satirlar[i]); } catch { continue; }
    if (kayit && kayit.type === 'PLANNER_RESPONSE' && kayit.source === 'MODEL') {
      return typeof kayit.content === 'string' && kayit.content.trim() ? kayit.content : null;
    }
    if (kayit && kayit.message && kayit.message.role === 'assistant') {
      const icerik = kayit.message.content;
      const metinParcalari = typeof icerik === 'string'
        ? icerik
        : (Array.isArray(icerik) ? icerik.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('') : '');
      return metinParcalari.trim() ? metinParcalari : null;
    }
  }
  return null;
}

function satirJsonOku(satir) {
  if (!satir.trim()) return null;
  try { return JSON.parse(satir); } catch { return null; }
}

// Antigravity Stop hook executionNum devam sayacıdır (ilk duruşta 0); gerçek tur araç çağrısı transcript tool_calls dizisinden sayılır.
export function turAracSayisiBul(transcriptYolu) {
  const metin = transcriptKuyruguOku(transcriptYolu);
  if (!metin) return null;
  const satirlar = metin.split(/\r?\n/);
  let gorulenModel = false;
  let toplam = 0;
  for (let i = satirlar.length - 1; i >= 0; i--) {
    const kayit = satirJsonOku(satirlar[i]);
    if (!kayit) continue;
    if (kayit.type === 'USER_INPUT') break;
    if (kayit.type !== 'PLANNER_RESPONSE' || kayit.source !== 'MODEL') continue;
    gorulenModel = true;
    toplam += Array.isArray(kayit.tool_calls) ? kayit.tool_calls.length : 0;
  }
  return gorulenModel ? toplam : null;
}

export function nedenMetni(denetim) {
  return 'Kapanış raporu §2.8 biçiminde değil (' + denetim.nedenler.join('; ') + '). Şu sırayla ve en çok 12 satırda yeniden yaz: ' +
    'Ölçüm varsa **Araç | Çağrı | Tespit** tablosu + **Toplam** (ilk satırda, satır toplamı Toplam ile eşit), ' +
    '**Araç/kurulum** (tek satır), **Nasıl geldim?** (tek cümle), **Ters giden**, ' +
    '**Hedef bitti mi?** (Evet/Kısmen/Hayır; eksik madde varsa Kısmen), **Sizden beklenen** (yoksa `Yok`), **Fırsat** (varsa). ' +
    'Her başlık kendi satırında başlasın; satır içi başlık kullanılmasın. Tablo dışındaki satırlar 12\'yi aşmasın.';
}

// Continue sayacı: süreç tek atımlık olduğundan dosya (ya da bellek) üzerinden tutulur; oturum başına en fazla MAKS_CONTINUE itme yapılır, sonrası bırakılır (sonsuz döngü yok).
const bellekDurumu = {};
function durumOku(durumYolu) {
  if (!durumYolu) return bellekDurumu;
  try { return JSON.parse(fs.readFileSync(durumYolu, 'utf8')) || {}; } catch { return {}; }
}
function durumYaz(durumYolu, durum) {
  if (!durumYolu) return;
  try {
    fs.mkdirSync(path.dirname(durumYolu), { recursive: true });
    const gecici = durumYolu + '.tmp';
    fs.writeFileSync(gecici, JSON.stringify(durum));
    fs.renameSync(gecici, durumYolu);
  } catch { /* sayaç yazılamazsa itme yine de bir kez yapılır; sonraki süreçte sayaç sıfırdan başlar */ }
}

// Stop girdisinden karar üretir: ZCode (hook_event_name/toolCallCount/last_assistant_message) ve Antigravity (executionNum/transcript) desteklenir.
// Basit oturum, devam eden Antigravity turu ve okunamayan transcript durdurulmaz.
export function kararVer(girdi, { oku = sonRaporuBul, aracSay = turAracSayisiBul, esik = KARMA_ESIK, durumYolu = null } = {}) {
  if (!girdi || typeof girdi !== 'object') return { karar: 'allow' };
  const olay = girdi.hookEventName || girdi.hook_event_name;
  if (olay && olay !== 'Stop') return { karar: 'allow' };
  const zcode = girdi.hook_event_name === 'Stop' || (!Object.hasOwn(girdi, 'executionNum') && (Object.hasOwn(girdi, 'toolCallCount') || typeof girdi.last_assistant_message === 'string' || Object.hasOwn(girdi, 'stop_hook_active')));
  const platform = zcode ? 'zcode' : 'antigravity';
  if (!zcode && girdi.continuationActive === true) return { karar: 'allow', platform };
  const yol = girdi.transcriptPath || girdi.transcript_path;
  const transcriptArac = !zcode && yol ? aracSay(yol) : null;
  const sayac = zcode ? Number(girdi.toolCallCount) : (transcriptArac !== null ? transcriptArac : Number(girdi.executionNum));
  const turAracSayisi = zcode ? Number(girdi.toolCallCount) : transcriptArac;
  if (!Number.isFinite(sayac) || sayac < esik) return { karar: 'allow', platform, turAracSayisi };
  const metin = zcode && typeof girdi.last_assistant_message === 'string' && girdi.last_assistant_message.trim()
    ? girdi.last_assistant_message
    : oku(yol);
  if (!metin) return { karar: 'allow', platform, turAracSayisi };
  const denetim = raporDenetle(metin);
  const anahtar = String(girdi.conversationId || girdi.session_id || yol || 'varsayilan');
  if (denetim.gecerli) {
    const durum = durumOku(durumYolu);
    if (durum[anahtar]) { delete durum[anahtar]; durumYaz(durumYolu, durum); }
    return { karar: 'allow', denetim, platform, turAracSayisi };
  }
  const durum = durumOku(durumYolu);
  const adet = (durum[anahtar] && durum[anahtar].adet) || 0;
  if (adet >= MAKS_CONTINUE) {
    delete durum[anahtar];
    durumYaz(durumYolu, durum);
    return { karar: 'allow', denetim, platform, turAracSayisi };
  }
  durum[anahtar] = { adet: adet + 1, sonSayac: sayac, platform };
  durumYaz(durumYolu, durum);
  return { karar: 'continue', reason: nedenMetni(denetim), denetim, platform, turAracSayisi };
}

const KAPANIS_LOG_SINIRI_BAYT = 10 * 1024 * 1024;
function logla(girdi, sonuc) {
  try {
    fs.mkdirSync(path.dirname(KAPANIS_LOG), { recursive: true });
    try {
      if (fs.statSync(KAPANIS_LOG).size > KAPANIS_LOG_SINIRI_BAYT) fs.renameSync(KAPANIS_LOG, KAPANIS_LOG + '.1');
    } catch { /* dosya yoksa sorun değil */ }
    fs.appendFileSync(KAPANIS_LOG, JSON.stringify({
      zaman: new Date().toISOString(),
      kaynak: 'stop-hook',
      platform: sonuc.platform || 'antigravity',
      oturum: girdi.conversationId || girdi.session_id || '',
      model: girdi.modelName || '',
      executionNum: Number(girdi.executionNum) || 0,
      toolCallCount: Number(girdi.toolCallCount) || 0,
      turAracSayisi: Number.isFinite(sonuc.turAracSayisi) ? sonuc.turAracSayisi : null,
      karar: sonuc.karar,
      nedenler: (sonuc.denetim && sonuc.denetim.nedenler) || [],
      satir: sonuc.denetim ? sonuc.denetim.satir : 0,
      tablo: sonuc.denetim ? sonuc.denetim.tablo.var : false
    }) + '\n');
  } catch {
    // Log yazılamaması kapanış kararını düşürmez.
  }
}

const KANCA_GIRDI_SINIRI_BAYT = 1024 * 1024;
const KANCA_DEADLINE_MS = 5000;

function sinirliOku(fd, sinirBayt, deadlineMs) {
  return new Promise((cozum) => {
    const parcalar = [];
    let toplam = 0;
    let bitti = false;
    const bitir = (metin) => { if (!bitti) { bitti = true; cozum(metin); } };
    const zamanlayici = setTimeout(() => { try { process.stdin.destroy(); } catch { /* yoksay */ } bitir(null); }, deadlineMs);
    process.stdin.on('data', (parca) => {
      toplam += parca.length;
      if (toplam > sinirBayt) { clearTimeout(zamanlayici); try { process.stdin.destroy(); } catch { /* yoksay */ } bitir(null); return; }
      parcalar.push(parca);
    });
    process.stdin.on('end', () => { clearTimeout(zamanlayici); bitir(Buffer.concat(parcalar).toString('utf8')); });
    process.stdin.on('error', () => { clearTimeout(zamanlayici); bitir(null); });
  });
}

async function main() {
  let girdi = {};
  let ham = null;
  try { ham = await sinirliOku(0, KANCA_GIRDI_SINIRI_BAYT, KANCA_DEADLINE_MS); } catch { ham = null; }
  if (ham === null) { console.log(JSON.stringify({ decision: 'allow' })); return; }
  try { girdi = ham.trim() ? JSON.parse(ham) : {}; } catch { console.log(JSON.stringify({ decision: 'allow' })); return; }
  const sonuc = kararVer(girdi, { durumYolu: KAPANIS_DURUM });
  logla(girdi, sonuc);
  const cikti = sonuc.karar === 'continue'
    ? (sonuc.platform === 'zcode' ? { decision: 'block', reason: sonuc.reason } : { decision: 'continue', reason: sonuc.reason })
    : { decision: 'allow' };
  console.log(JSON.stringify(cikti));
}

function ayniDosyaMi(a, b) {
  const norm = (x) => { try { return fs.realpathSync(x); } catch { return path.resolve(x); } };
  const ka = norm(a), kb = norm(b);
  return process.platform === 'win32' || process.platform === 'darwin' ? ka.toLowerCase() === kb.toLowerCase() : ka === kb;
}

if (process.argv[1] && ayniDosyaMi(process.argv[1], fileURLToPath(import.meta.url))) {
  main().catch(() => { try { console.log(JSON.stringify({ decision: 'allow' })); } catch { /* stdout kapaliysa cik */ } });
}
