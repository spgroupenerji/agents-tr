#!/usr/bin/env node
// Kullanım ölçümü: platform oturum kayıtlarından araç çağrısı, hata, bağlam ve token özeti çıkarır.
// Ajan döngüsünün dışında çalışır; kaynaklar salt okunur açılır, mesaj içeriği okunmaz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const VARSAYILAN_GUN = 7;
export const ZCODE_DB = path.join(os.homedir(), '.zcode', 'cli', 'db', 'db.sqlite');
export const OPENCODE_DB = path.join(os.homedir(), '.local', 'share', 'opencode', 'opencode.db');
export const ANTIGRAVITY_KOK = path.join(os.homedir(), '.gemini', 'antigravity', 'conversations');
export const ANTIGRAVITY_SUMMARIES_DB = path.join(os.homedir(), '.gemini', 'antigravity', 'conversation_summaries.db');
export const ANTIGRAVITY_BRAIN_KOK = path.join(os.homedir(), '.gemini', 'antigravity', 'brain');
export const KOPRU_LOG = path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'yerel-araclar.jsonl');

const GUN_MS = 24 * 60 * 60 * 1000;
const BUYUK_ISTEK_TOKEN = 300000;
const UZUN_TUR_ISTEK = 100;
const KAPSAM_KAYNAGI = Object.freeze({ antigravity: 'transcript kayıtları', varsayilan: 'veritabanına yazılmış turlar; aktif tur henüz yazılmamış olabilir' });
export const EDIT_HATA_ORANI_ESIK = 0.25;
const ANTIGRAVITY_ARAC_ESLEME = Object.freeze({
  read_file: 'Read', edit_file: 'Edit', write_file: 'Write', run_command: 'Bash',
  search_web: 'WebSearch', update_steps: 'update_steps', update_focus: 'update_focus',
  manage_task: 'manage_task', call_mcp_tool: 'call_mcp_tool', mcp_fastsh_run: 'mcp__fastsh__run',
  mcp_fastsh_run_batch: 'mcp__fastsh__run_batch'
});

function varintOku(buf, bas) {
  let deger = 0;
  let kaydir = 0;
  let i = bas;
  while (i < buf.length && kaydir < 35) {
    const byte = buf[i++];
    deger |= (byte & 0x7f) << kaydir;
    if ((byte & 0x80) === 0) return { deger, sonraki: i };
    kaydir += 7;
  }
  return null;
}

// Antigravity call_mcp_tool JSON argümanından iç sunucu/araç adını mcp__<sunucu>__<araç> biçiminde çözer.
function antigravityMcpAdiCoz(hamArgs, varsayilan = 'call_mcp_tool') {
  try {
    const obj = typeof hamArgs === 'string' ? JSON.parse(hamArgs) : (hamArgs || {});
    const sunucu = typeof obj.ServerName === 'string' ? obj.ServerName.replace(/^"|"$/g, '') : '';
    const arac = typeof obj.ToolName === 'string' ? obj.ToolName.replace(/^"|"$/g, '') : '';
    if (sunucu && arac) return 'mcp__' + sunucu + '__' + arac;
  } catch { /* JSON değilse dış araç adı korunur */ }
  return varsayilan;
}

function antigravityMcpJsonOku(b, son) {
  if (son + 2 > b.length || b[son] !== 0x1a) return { ad: 'call_mcp_tool', son };
  const jsonOk = varintOku(b, son + 1);
  if (!jsonOk || jsonOk.deger <= 0 || jsonOk.sonraki + jsonOk.deger > b.length) return { ad: 'call_mcp_tool', son };
  const jsonMetin = b.subarray(jsonOk.sonraki, jsonOk.sonraki + jsonOk.deger).toString('utf8');
  return { ad: antigravityMcpAdiCoz(jsonMetin, 'call_mcp_tool'), son: jsonOk.sonraki + jsonOk.deger };
}

// Antigravity adım metadata'sı protobuf'tur: call_<id> (0x0a), araç adı (0x12), call_mcp_tool için argüman JSON (0x1a).
function antigravityAracAdlari(metadata) {
  const b = Buffer.isBuffer(metadata) ? metadata : Buffer.from(metadata || []);
  const adlar = [];
  for (let i = 0; i + 2 < b.length; i++) {
    if (b[i] !== 0x0a) continue;
    const idOk = varintOku(b, i + 1);
    if (!idOk || !idOk.deger || idOk.sonraki + idOk.deger > b.length) continue;
    const kimlik = b.subarray(idOk.sonraki, idOk.sonraki + idOk.deger).toString('latin1');
    if (!/^call_[A-Za-z0-9_-]+$/.test(kimlik)) continue;
    const n = idOk.sonraki + idOk.deger;
    if (n + 2 > b.length || b[n] !== 0x12) continue;
    const adOk = varintOku(b, n + 1);
    if (!adOk || !adOk.deger || adOk.sonraki + adOk.deger > b.length) continue;
    let ad = b.subarray(adOk.sonraki, adOk.sonraki + adOk.deger).toString('utf8');
    let son = adOk.sonraki + adOk.deger;
    if (ad === 'call_mcp_tool') ({ ad, son } = antigravityMcpJsonOku(b, son));
    if (/^[A-Za-z0-9_.:-]+$/.test(ad)) adlar.push(ANTIGRAVITY_ARAC_ESLEME[ad] || ad);
    i = son - 1;
  }
  return adlar;
}
const KOD_UZANTILARI = new Set([
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.php', '.py', '.rb', '.go', '.rs',
  '.java', '.kt', '.kts', '.cs', '.cpp', '.cc', '.c', '.h', '.hpp', '.swift', '.sql',
  '.sh', '.bash', '.ps1', '.html', '.css', '.scss', '.less', '.vue', '.svelte', '.astro'
]);
const ARAC_ESLEME = Object.freeze({
  bash: 'Bash', shell: 'Bash', edit: 'Edit', read: 'Read', write: 'Write', grep: 'Grep', glob: 'Glob',
  execute: 'Execute', webfetch: 'WebFetch', websearch: 'WebSearch', task: 'Task', todowrite: 'TodoWrite'
});

function sayi(deger) {
  return Number.isFinite(Number(deger)) ? Number(deger) : 0;
}

function kb(bayt) {
  return Math.round((sayi(bayt) / 1024) * 10) / 10;
}

// Araç çıktısının bayt cinsinden boyutu; platform kaydı vermediyse metinden hesaplanır.
function baytHesapla(cikti, verilen) {
  const b = sayi(verilen);
  if (b > 0) return b;
  return Buffer.byteLength(typeof cikti === 'string' ? cikti : '', 'utf8');
}

export function komutSinifi(komut) {
  const metin = typeof komut === 'string' ? komut.trim() : '';
  if (!metin) return 'diger';
  if (/(^|\s)(cat|type|head|tail|more|less|bat|get-content|gc|sed\s+-n)\b/i.test(metin)) return 'okuma';
  if (/(^|\s)(grep|rg|ripgrep|findstr|select-string|find|fd|dir\s+\/s|ls(?=\s|$)|get-childitem|gci)\b/i.test(metin)) return 'arama';
  return 'diger';
}

// Kod dosyası düzenlemesi köprü ihtiyacının ölçütüdür; belge düzenlemesi köprü 0'ını sapma yapmaz.
function kodDosyasiMi(yol) {
  const m = String(yol || '').toLowerCase().match(/(\.[^./\\]+)$/);
  return m ? KOD_UZANTILARI.has(m[1]) : false;
}

export function editNedeni(mesaj) {
  const m = typeof mesaj === 'string' ? mesaj : '';
  if (/has not been read yet|not been read/i.test(m)) return 'okunmadi';
  if (/modified since read|has changed since|changed since read/i.test(m)) return 'degisti';
  if (/Found \d+ matches|multiple matches|replace_all/i.test(m)) return 'coklu';
  if (/not found in file|string to replace not found|no match/i.test(m)) return 'bulunamadi';
  return 'diger';
}

export function aracAdi(ad) {
  const anahtar = typeof ad === 'string' ? ad.toLowerCase() : '';
  if (ARAC_ESLEME[anahtar]) return ARAC_ESLEME[anahtar];
  if (anahtar.startsWith('mcp__')) return ad;
  return ad || '?';
}

async function sqliteAc(yol, { yazma = false } = {}) {
  let mod;
  try {
    mod = await import('node:sqlite');
  } catch (e) {
    throw new Error('node:sqlite yüklenemedi (Node 24+ gerekli): ' + (e instanceof Error ? e.message : String(e)));
  }
  const db = new mod.DatabaseSync(yol, { readOnly: !yazma });
  try { db.exec('PRAGMA busy_timeout = 5000'); } catch { /* pragma desteklenmezse yoksay */ }
  return db;
}

function kaynakYok(kaynak, not) {
  return { durum: 'kaynak-yok', kaynak, not };
}

function araclarEkle(hedef, ad, kayit) {
  const anahtar = aracAdi(ad);
  if (!hedef[anahtar]) hedef[anahtar] = { cagri: 0, hata: 0, retry: 0, bayt: 0, sureMs: 0 };
  const o = hedef[anahtar];
  o.cagri += sayi(kayit.cagri);
  o.hata += sayi(kayit.hata);
  o.retry += sayi(kayit.retry);
  o.bayt += sayi(kayit.bayt);
  o.sureMs += sayi(kayit.sureMs);
}

export async function zcodeOku(dbYolu = ZCODE_DB, gun = VARSAYILAN_GUN, { simdi = Date.now(), sessionId = '' } = {}) {
  if (!fs.existsSync(dbYolu)) return kaynakYok(dbYolu, 'ZCode veritabanı yok');
  const kesim = simdi - gun * GUN_MS;
  const aracWhere = sessionId ? 'session_id = ?' : 'started_at >= ?';
  const aracParams = sessionId ? [sessionId] : [kesim];
  const partWhere = sessionId ? 'session_id = ?' : 'time_created >= ?';
  const partParams = sessionId ? [sessionId] : [kesim];
  let db;
  try {
    db = await sqliteAc(dbYolu);
  } catch (e) {
    return { durum: 'destek-yok', kaynak: dbYolu, hata: e instanceof Error ? e.message : String(e) };
  }
  try {
    const araclar = {};
    for (const r of db.prepare('select tool_name ad, count(*) cagri, sum(case when status != \'completed\' then 1 else 0 end) hata, sum(retry_count) retry, sum(output_bytes) bayt, sum(duration_ms) sure from tool_usage where ' + aracWhere + ' group by tool_name order by cagri desc').all(...aracParams)) {
      araclarEkle(araclar, r.ad, { cagri: r.cagri, hata: r.hata, retry: r.retry, bayt: r.bayt, sureMs: r.sure });
    }
    const editNedenleri = { okunmadi: 0, degisti: 0, coklu: 0, bulunamadi: 0, diger: 0 };
    for (const r of db.prepare('select error_message m, count(*) n from tool_usage where ' + aracWhere + ' and tool_name = \'Edit\' and status != \'completed\' group by error_message').all(...aracParams)) {
      editNedenleri[editNedeni(r.m)] += sayi(r.n);
    }
    const bash = { toplam: 0, okuma: 0, arama: 0, diger: 0, bayt: 0, okumaBayt: 0, aramaBayt: 0 };
    let bozuk = 0;
    for (const r of db.prepare('select data from part where ' + partWhere + ' and json_extract(data, \'$.type\') = \'tool\' and json_extract(data, \'$.tool\') = \'Bash\'').all(...partParams)) {
      let p;
      try { p = JSON.parse(r.data); } catch { bozuk++; continue; }
      const komut = p && p.state && p.state.input ? p.state.input.command : '';
      const sinif = komutSinifi(komut);
      const bayt = baytHesapla(p && p.state ? p.state.output : '', p && p.state && p.state.metadata && p.state.metadata.serialization ? p.state.metadata.serialization.originalBytes : 0);
      bash.toplam++;
      bash[sinif]++;
      bash.bayt += bayt;
      if (sinif === 'okuma') bash.okumaBayt += bayt;
      if (sinif === 'arama') bash.aramaBayt += bayt;
    }
    const turn = db.prepare('select count(*) turn, sum(input_tokens) gin, sum(output_tokens) gout, sum(reasoning_tokens) greason, sum(cache_read_input_tokens) gcache, sum(model_request_count) mreq, sum(tool_call_count) tc from turn_usage where ' + aracWhere).get(...aracParams) || {};
    const uzun = db.prepare('select count(*) n from turn_usage where ' + aracWhere + ' and model_request_count >= ?').get(...aracParams, UZUN_TUR_ISTEK).n;
    const istek = db.prepare('select count(*) n, max(input_tokens) enBuyuk, avg(input_tokens) ortalama, sum(cache_read_input_tokens) gcache from model_usage where ' + aracWhere).get(...aracParams) || {};
    const kodDosyalari = new Set();
    for (const r of db.prepare('select data from part where ' + partWhere + " and json_extract(data, '$.type') = 'tool' and json_extract(data, '$.tool') in ('Edit', 'Write')").all(...partParams)) {
      let p;
      try { p = JSON.parse(r.data); } catch { bozuk++; continue; }
      const girdi = p && p.state && p.state.input ? p.state.input : {};
      const yol = girdi.file_path || girdi.filePath || '';
      if (kodDosyasiMi(yol)) kodDosyalari.add(String(yol).toLowerCase());
    }
    const compaction = { toplam: 0, otomatik: 0, manuel: 0, enBuyukOncesi: 0, enKucukSonrasi: 0 };
    for (const r of db.prepare('select json_extract(data, \'$.auto\') auto, count(*) n, max(json_extract(data, \'$.preCompactTokenCount\')) once, min(json_extract(data, \'$.postCompactTokenCount\')) sonra from part where ' + partWhere + ' and json_extract(data, \'$.type\') = \'compaction\' group by auto').all(...partParams)) {
      const n = sayi(r.n);
      compaction.toplam += n;
      if (sayi(r.auto) === 1) compaction.otomatik += n; else compaction.manuel += n;
      compaction.enBuyukOncesi = Math.max(compaction.enBuyukOncesi, sayi(r.once));
      const sonra = sayi(r.sonra);
      if (sonra > 0) compaction.enKucukSonrasi = compaction.enKucukSonrasi ? Math.min(compaction.enKucukSonrasi, sonra) : sonra;
    }
    return {
      durum: 'ok',
      kaynak: dbYolu,
      araclar,
      editNedenleri,
      bash,
      kodDuzenleme: kodDosyalari.size,
      token: {
        turn: sayi(turn.turn),
        modelIstegi: sayi(turn.mreq),
        aracCagrisi: sayi(turn.tc),
        girdi: sayi(turn.gin),
        cikti: sayi(turn.gout),
        reasoning: sayi(turn.greason),
        cacheOkuma: sayi(turn.gcache),
        uzunTurn: sayi(uzun),
        enBuyukIstek: sayi(istek.enBuyuk),
        ortalamaIstek: Math.round(sayi(istek.ortalama))
      },
      compaction,
      bozukKayit: bozuk
    };
  } finally {
    db.close();
  }
}

function normDizin(dizin) {
  const duz = String(dizin || '').replace(/\\/g, '/').replace(/\/+$/, '');
  // Linux dizin eslesmesi buyuk/kucuk harf duyarlidir; Windows/macOS'ta degildir.
  return process.platform === 'linux' ? duz : duz.toLowerCase();
}

function milyon(n) {
  return (sayi(n) / 1000000).toFixed(2).replace('.', ',') + 'M';
}

export async function zcodeOturumOku(dbYolu = ZCODE_DB, oturumId = '') {
  if (!oturumId) throw new Error('oturum kimliği gerekli');
  return zcodeOku(dbYolu, VARSAYILAN_GUN, { sessionId: oturumId });
}

export async function oturumBul(dbYolu = ZCODE_DB, oturumId = '') {
  if (!oturumId || !fs.existsSync(dbYolu)) return null;
  let db;
  try { db = await sqliteAc(dbYolu); } catch (e) { throw new Error('veritabanı açılamadı: ' + dbYolu + ' (' + (e instanceof Error ? e.message : String(e)) + ')'); }
  try {
    return db.prepare('select id, title, directory, time_created, time_updated from session where id = ?').get(oturumId) || null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

// Kapanış ölçümü için son oturumu bulur: dizin eşleşmesi büyük/küçük harf ve yol ayırıcıdan bağımsızdır.
export async function sonOturumBul(dbYolu = ZCODE_DB, dizin = process.cwd(), saat = 6, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(dbYolu)) return null;
  const kesim = simdi - sayi(saat) * 3600 * 1000;
  let db;
  try { db = await sqliteAc(dbYolu); } catch (e) { throw new Error('veritabanı açılamadı: ' + dbYolu + ' (' + (e instanceof Error ? e.message : String(e)) + ')'); }
  try {
    const hedef = normDizin(dizin);
    for (const r of db.prepare('select id, title, directory, time_created, time_updated from session where time_updated >= ? order by time_updated desc limit 100').all(kesim)) {
      if (normDizin(r.directory) === hedef) return r;
    }
    return null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

// Kapanış raporunun 3. maddesi: araç başına çağrı/tespit tablosu ve tek satır toplam.
// Uyarılar yalnız ölçülen sapmaları söyler; kod dosyası düzenlenmediyse köprü 0'ı sapma sayılmaz.
export function kapanisMetni(oturum, sonuc, platform = '') {
  const t = sonuc.token || {};
  const toplam = sayi(t.aracCagrisi) || Object.values(sonuc.araclar || {}).reduce((s, o) => s + sayi(o.cagri), 0);
  const cache = sayi(t.girdi) ? ((100 * sayi(t.cacheOkuma)) / sayi(t.girdi)).toFixed(1).replace('.', ',') : '0,0';
  const a = sonuc.araclar || {};
  const topla = (kosul) => Object.entries(a).filter(([ad]) => kosul(ad.toLowerCase())).reduce((s, [, o]) => ({ cagri: s.cagri + sayi(o.cagri), hata: s.hata + sayi(o.hata) }), { cagri: 0, hata: 0 });
  const serena = topla((ad) => ad.includes('serena'));
  const kopru = topla((ad) => ad.includes('yerel-araclar') || ad.includes('trail'));
  const context7 = topla((ad) => ad.includes('context7'));
  const contextMode = topla((ad) => ad.includes('context-mode'));
  const chrome = topla((ad) => ad.includes('chrome'));
  const bashArac = topla((ad) => ad === 'bash');
  const read = topla((ad) => ad === 'read');
  const edit = topla((ad) => ad === 'edit');
  const write = topla((ad) => ad === 'write');
  const beceri = topla((ad) => ad === 'skill' || ad === 'toolsearch');
  const bilinen = (ad) => ad.includes('serena') || ad.includes('yerel-araclar') || ad.includes('trail') || ad.includes('ripwire') || ad.includes('context7') || ad.includes('context-mode') || ad.includes('chrome') || ['bash', 'read', 'edit', 'write', 'skill', 'toolsearch'].includes(ad);
  const digerler = Object.entries(a).filter(([ad]) => !bilinen(ad.toLowerCase()));
  const digerCagri = digerler.reduce((s, [, o]) => s + sayi(o.cagri), 0);
  const hataEki = (o) => o.hata ? o.hata + ' hata' : '';
  const neden = sonuc.editNedenleri || {};
  const kodDurumu = sonuc.kodDuzenleme === undefined ? 'bilinmiyor' : (sayi(sonuc.kodDuzenleme) > 0 ? 'var' : 'yok');
  const serenaTespit = serena.cagri ? [hataEki(serena)] : [kodDurumu === 'yok' ? 'görev aracı; bu oturumda gerekmedi' : kodDurumu === 'var' ? 'görev aracı; çağrılmadı' : ''];
  const kopruTespit = kopru.cagri ? [hataEki(kopru)] : [kodDurumu === 'yok' ? 'kod değişikliği yok; gerekmedi' : kodDurumu === 'var' ? '**kaçırıldı**' : 'ölçülemedi; kod değişikliği bilinmiyor'];
  const editEki = [hataEki(edit)];
  if (sayi(neden.okunmadi)) editEki.push('okunmadı ' + sayi(neden.okunmadi));
  if (sayi(neden.degisti)) editEki.push('değişti ' + sayi(neden.degisti));
  const bashOkuma = sonuc.bash ? sayi(sonuc.bash.okuma) : 0;
  const bashArama = sonuc.bash ? sayi(sonuc.bash.arama) : 0;
  const bashEki = [];
  if (bashOkuma || bashArama) bashEki.push(bashOkuma + ' okuma, ' + bashArama + ' arama');
  if (bashOkuma + bashArama > read.cagri) bashEki.push('**Read yerine**');
  const satirlar = [
    'KAPANIŞ ÖLÇÜMÜ — 1. NASIL GELDİM?',
    'Oturum: ' + (oturum.title || oturum.id) + ' (' + oturum.id + ') — ana oturum; alt ajan oturumları hariç; ' + (KAPSAM_KAYNAGI[platform] || KAPSAM_KAYNAGI.varsayilan),
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |'
  ];
  const satir = (ad, cagri, tespit) => satirlar.push('| ' + ad + ' | ' + cagri + ' | ' + (tespit.filter(Boolean).join('; ') || (cagri ? '—' : 'kullanılmadı')) + ' |');
  satir('serena', serena.cagri, serenaTespit);
  satir('ripwire/trail (köprü)', kopru.cagri, kopruTespit);
  satir('context7 / context-mode', context7.cagri + ' / ' + contextMode.cagri, [
    context7.cagri ? (hataEki(context7) || 'sorgu') : 'sorgu yok',
    contextMode.cagri ? (hataEki(contextMode) || 'büyük çıktı') : 'eşik altı'
  ]);
  satir('Chrome DevTools', chrome.cagri, [hataEki(chrome)]);
  satir('Bash', bashArac.cagri, bashEki);
  satir('Read / Edit / Write', [read.cagri, edit.cagri, write.cagri].join(' / '), editEki);
  satir('Skill / ToolSearch', beceri.cagri, []);
  if (digerCagri) {
    const adlar = digerler.sort((x, y) => y[1].cagri - x[1].cagri).slice(0, 3).map(([ad, o]) => ad + ' ' + o.cagri).join(', ');
    satir('Diğer', digerCagri, [adlar]);
  }
  satirlar.push('**Toplam:** ' + toplam + ' araç çağrısı | ' + sayi(t.turn) + ' turn | ' + sayi(t.modelIstegi) + ' model isteği | ' + milyon(t.girdi) + ' girdi (%' + cache + ' cache) | ' + sayi((sonuc.compaction || {}).toplam) + ' compaction');
  const uyarilar = [];
  if (kopru.cagri === 0 && kodDurumu === 'var') uyarilar.push('köprü (ripwire/trail) 0');
  if (bashOkuma + bashArama > read.cagri) uyarilar.push('dosya okuma/arama Bash\'te yoğun');
  if (edit.cagri > 0 && edit.hata / edit.cagri > EDIT_HATA_ORANI_ESIK) uyarilar.push('Edit hata oranı %' + Math.round((100 * edit.hata) / edit.cagri) + ' (eşik %' + Math.round(100 * EDIT_HATA_ORANI_ESIK) + ')');
  if (sayi(t.modelIstegi) >= UZUN_TUR_ISTEK && sayi((sonuc.compaction || {}).toplam) === 0) uyarilar.push('uzun tur, compaction yok; dur/handoff');
  if (uyarilar.length) satirlar.push('Uyarı: ' + uyarilar.join('; '));
  return satirlar.join('\n');
}

// OpenCode 2.6+ araç çıktısı state.content metin parçalarında, hata metni state.error.message alanındadır.
function opencodeCikti(p) {
  const icerik = p && p.state && Array.isArray(p.state.content) ? p.state.content : [];
  return icerik.map((c) => (c && typeof c.text === 'string' ? c.text : '')).join('');
}

function opencodeHataMetni(p) {
  const e = p && p.state ? p.state.error : '';
  if (typeof e === 'string') return e;
  return e && typeof e.message === 'string' ? e.message : '';
}

function opencodeAracKaydi(p, yeniSema) {
  const ad = p && (p.name || p.tool) ? (p.name || p.tool) : '?';
  const hata = !(p && p.state && p.state.status === 'completed');
  const cikti = yeniSema ? opencodeCikti(p) : (p && p.state ? p.state.output : '');
  const hataMetni = yeniSema ? opencodeHataMetni(p) : ((p && p.state && (p.state.error || p.state.output)) || '');
  const girdi = p && p.state && p.state.input ? p.state.input : {};
  const komut = girdi.command || '';
  const yol = girdi.path || girdi.file_path || girdi.filePath || '';
  const kod = typeof girdi.code === 'string' ? girdi.code : '';
  return { ad, hata, cikti, hataMetni, komut, yol, kod };
}

// Code Mode'da MCP araçları execute içinden tools.<ns>.<işlev>(...) ya da tools["<ns>"].<işlev>(...) ile çağrılır.
function opencodeExecuteAraclari(kod) {
  const adlar = [];
  const desen = /tools(?:\.([A-Za-z0-9_]+)|\["([^"]+)"\])\.?(?:\["([^"]+)"\]|([A-Za-z0-9_-]+))?\s*\(/g;
  for (const m of String(kod || '').matchAll(desen)) {
    const alan = m[1] || m[2] || '';
    const islev = m[3] || m[4] || '';
    if (!alan || alan === 'search' || !islev) continue;
    adlar.push(alan + '.' + islev);
  }
  return adlar;
}

function opencodeAracEkle(araclar, editNedenleri, bash, kodDosyalari, k) {
  const bayt = baytHesapla(k.cikti);
  araclarEkle(araclar, k.ad, { cagri: 1, hata: k.hata ? 1 : 0, bayt });
  const adKucuk = k.ad.toLowerCase();
  if ((adKucuk === 'edit' || adKucuk === 'write') && kodDosyasiMi(k.yol)) kodDosyalari.add(String(k.yol).toLowerCase());
  if (adKucuk === 'execute') {
    for (const ad of opencodeExecuteAraclari(k.kod)) araclarEkle(araclar, ad, { cagri: 1, hata: 0, bayt: 0 });
  }
  if (adKucuk === 'edit' && k.hata) editNedenleri[editNedeni(k.hataMetni)]++;
  if (adKucuk !== 'bash' && adKucuk !== 'shell') return;
  const sinif = komutSinifi(k.komut);
  bash.toplam++;
  bash[sinif]++;
  bash.bayt += bayt;
  if (sinif === 'okuma') bash.okumaBayt += bayt;
  if (sinif === 'arama') bash.aramaBayt += bayt;
}

function opencodeAraclariTopla(kayitlar, yeniSema) {
  const araclar = {};
  const editNedenleri = { okunmadi: 0, degisti: 0, coklu: 0, bulunamadi: 0, diger: 0 };
  const bash = { toplam: 0, okuma: 0, arama: 0, diger: 0, bayt: 0, okumaBayt: 0, aramaBayt: 0 };
  const kodDosyalari = new Set();
  let bozuk = 0;
  for (const r of kayitlar) {
    let p;
    try { p = JSON.parse(r.data); } catch { bozuk++; continue; }
    opencodeAracEkle(araclar, editNedenleri, bash, kodDosyalari, opencodeAracKaydi(p, yeniSema));
  }
  return { araclar, editNedenleri, bash, kodDuzenleme: kodDosyalari.size, bozuk };
}

function opencodeTokenlariTopla(kayitlar) {
  const token = { istekSayisi: 0, girdi: 0, cikti: 0, reasoning: 0, cacheOkuma: 0, enBuyukIstek: 0, buyukIstek: 0, ortalamaIstek: 0 };
  let bozuk = 0;
  for (const r of kayitlar) {
    let m;
    try { m = JSON.parse(r.data); } catch { bozuk++; continue; }
    const t = m && m.tokens ? m.tokens : {};
    const girdi = sayi(t.input) + sayi(t.cache && t.cache.read) + sayi(t.cache && t.cache.write);
    token.istekSayisi++;
    token.girdi += girdi;
    token.cikti += sayi(t.output);
    token.reasoning += sayi(t.reasoning);
    token.cacheOkuma += sayi(t.cache && t.cache.read);
    token.enBuyukIstek = Math.max(token.enBuyukIstek, girdi);
    if (girdi >= BUYUK_ISTEK_TOKEN) token.buyukIstek++;
  }
  token.ortalamaIstek = token.istekSayisi ? Math.round(token.girdi / token.istekSayisi) : 0;
  return { token, bozuk };
}

export async function opencodeOku(dbYolu = OPENCODE_DB, gun = VARSAYILAN_GUN, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(dbYolu)) return kaynakYok(dbYolu, 'OpenCode veritabanı yok');
  const kesim = simdi - gun * GUN_MS;
  let db;
  try {
    db = await sqliteAc(dbYolu);
  } catch (e) {
    return { durum: 'destek-yok', kaynak: dbYolu, hata: e instanceof Error ? e.message : String(e) };
  }
  try {
    const tablolar = new Set(db.prepare("select name from sqlite_master where type = 'table'").all().map((r) => r.name));
    const yeniSema = tablolar.has('session_part') && tablolar.has('session_message');
    const aracKayitlari = yeniSema
      ? db.prepare("select data from session_part where time_created >= ? and type = 'tool'").all(kesim)
      : db.prepare("select data from part where time_created >= ? and json_extract(data, '$.type') = 'tool'").all(kesim);
    const mesajKayitlari = yeniSema
      ? db.prepare("select data from session_message where type = 'assistant' and json_extract(data, '$.time.created') >= ?").all(kesim)
      : db.prepare("select data from message where json_extract(data, '$.role') = 'assistant' and json_extract(data, '$.time.created') >= ?").all(kesim);
    const compaction = yeniSema
      ? db.prepare("select count(*) n from session_part where time_created >= ? and type = 'compaction'").get(kesim).n
      : db.prepare("select count(*) n from part where time_created >= ? and json_extract(data, '$.type') = 'compaction'").get(kesim).n;
    const arac = opencodeAraclariTopla(aracKayitlari, yeniSema);
    const tokenSonuc = opencodeTokenlariTopla(mesajKayitlari);
    return {
      durum: 'ok', kaynak: dbYolu, araclar: arac.araclar, editNedenleri: arac.editNedenleri, bash: arac.bash,
      kodDuzenleme: arac.kodDuzenleme,
      token: tokenSonuc.token, compaction: { toplam: sayi(compaction) }, bozukKayit: arac.bozuk + tokenSonuc.bozuk
    };
  } finally {
    db.close();
  }
}

// Oturum bazlı OpenCode ölçümü: session_part/session_message şemasında session_id süzgeciyle çalışır.
export async function opencodeOturumOku(dbYolu = OPENCODE_DB, oturumId = '') {
  if (!oturumId) throw new Error('oturum kimliği gerekli');
  if (!fs.existsSync(dbYolu)) return kaynakYok(dbYolu, 'OpenCode veritabanı yok');
  let db;
  try {
    db = await sqliteAc(dbYolu);
  } catch (e) {
    return { durum: 'destek-yok', kaynak: dbYolu, hata: e instanceof Error ? e.message : String(e) };
  }
  try {
    const tablolar = new Set(db.prepare("select name from sqlite_master where type = 'table'").all().map((r) => r.name));
    if (!(tablolar.has('session_part') && tablolar.has('session_message'))) {
      return { durum: 'destek-yok', kaynak: dbYolu, hata: 'oturum bazlı OpenCode ölçümü session_part/session_message şeması ister' };
    }
    const aracKayitlari = db.prepare("select data from session_part where session_id = ? and type = 'tool'").all(oturumId);
    const mesajKayitlari = db.prepare("select data from session_message where session_id = ? and type = 'assistant'").all(oturumId);
    const kullaniciSayisi = sayi((db.prepare("select count(*) n from session_message where session_id = ? and type = 'user'").get(oturumId) || {}).n);
    const compaction = sayi((db.prepare("select count(*) n from session_part where session_id = ? and type = 'compaction'").get(oturumId) || {}).n)
      + sayi((db.prepare("select count(*) n from session_message where session_id = ? and type = 'compaction'").get(oturumId) || {}).n);
    const arac = opencodeAraclariTopla(aracKayitlari, true);
    const tokenSonuc = opencodeTokenlariTopla(mesajKayitlari);
    const aracCagrisi = Object.values(arac.araclar).reduce((s, o) => s + sayi(o.cagri), 0);
    return {
      durum: 'ok', kaynak: dbYolu, araclar: arac.araclar, editNedenleri: arac.editNedenleri, bash: arac.bash,
      kodDuzenleme: arac.kodDuzenleme,
      token: { ...tokenSonuc.token, turn: kullaniciSayisi, modelIstegi: tokenSonuc.token.istekSayisi, aracCagrisi, uzunTurn: 0 },
      compaction: { toplam: compaction }, bozukKayit: arac.bozuk + tokenSonuc.bozuk
    };
  } finally {
    db.close();
  }
}

function opencodeOturumTablosu(db) {
  const tablolar = new Set(db.prepare("select name from sqlite_master where type = 'table'").all().map((r) => r.name));
  if (tablolar.has('session_v2')) return 'session_v2';
  return tablolar.has('session') ? 'session' : '';
}

export async function opencodeOturumBul(dbYolu = OPENCODE_DB, oturumId = '') {
  if (!oturumId || !fs.existsSync(dbYolu)) return null;
  let db;
  try {
    db = await sqliteAc(dbYolu);
  } catch (e) {
    throw new Error('veritabanı açılamadı: ' + dbYolu + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
  try {
    const tablo = opencodeOturumTablosu(db);
    if (!tablo) return null;
    return db.prepare('select id, title, directory, time_created, time_updated from ' + tablo + ' where id = ?').get(oturumId) || null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function opencodeSonOturumBul(dbYolu = OPENCODE_DB, dizin = process.cwd(), saat = 6, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(dbYolu)) return null;
  const kesim = simdi - sayi(saat) * 3600 * 1000;
  let db;
  try {
    db = await sqliteAc(dbYolu);
  } catch (e) {
    throw new Error('veritabanı açılamadı: ' + dbYolu + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
  try {
    const tablo = opencodeOturumTablosu(db);
    if (!tablo) return null;
    const hedef = normDizin(dizin);
    for (const r of db.prepare('select id, title, directory, time_created, time_updated from ' + tablo + ' where time_updated >= ? order by time_updated desc limit 100').all(kesim)) {
      if (normDizin(r.directory) === hedef) return r;
    }
    return null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

// Kapanış ölçümü için ZCode, OpenCode ve Antigravity kaynaklarından kimlik/dizin eşleşen oturumu seçer; platform verilirse daraltır.
export async function kapanisOturumuBul({
  zcodeDb = ZCODE_DB,
  opencodeDb = OPENCODE_DB,
  antigravityOzetDb = ANTIGRAVITY_SUMMARIES_DB,
  oturum = '',
  dizin = process.cwd(),
  saat = 6,
  platform = 'hepsi',
  simdi = Date.now()
} = {}) {
  const secim = String(platform || 'hepsi');
  const kaynaklar = [
    ['zcode', () => oturumBul(zcodeDb, oturum), () => sonOturumBul(zcodeDb, dizin, saat, { simdi })],
    ['opencode', () => opencodeOturumBul(opencodeDb, oturum), () => opencodeSonOturumBul(opencodeDb, dizin, saat, { simdi })],
    ['antigravity', () => antigravityOturumBul(antigravityOzetDb, oturum), () => antigravitySonOturumBul(antigravityOzetDb, dizin, saat, { simdi })]
  ].filter(([ad]) => secim === 'hepsi' || secim === ad);
  if (oturum) {
    for (const [ad, idBul] of kaynaklar) {
      const kayit = await idBul();
      if (kayit) return { platform: ad, oturum: kayit };
    }
    return null;
  }
  const adaylar = [];
  for (const [ad, , sonBul] of kaynaklar) {
    const kayit = await sonBul();
    if (kayit) adaylar.push({ platform: ad, oturum: kayit });
  }
  adaylar.sort((a, b) => sayi(b.oturum.time_updated) - sayi(a.oturum.time_updated));
  return adaylar[0] || null;
}

function uriDizinleri(workspaceUris) {
  let liste = [];
  try { liste = JSON.parse(workspaceUris || '[]'); } catch { liste = []; }
  if (!Array.isArray(liste)) return [];
  return liste.map((u) => {
    const ham = String(u || '');
    if (!ham.startsWith('file://')) return ham;
    try { return fileURLToPath(ham); } catch {
      try { return decodeURIComponent(ham.replace(/^file:\/\/\/?/, '')); } catch { return ham.replace(/^file:\/\/\/?/, ''); }
    }
  });
}

function antigravityOturumKaydi(r) {
  const zaman = Date.parse(String(r.last_modified_time || '').replace(' ', 'T'));
  const dizinler = uriDizinleri(r.workspace_uris);
  return {
    id: r.conversation_id,
    title: r.title || r.conversation_id,
    directory: dizinler[0] || '',
    dizinler,
    step_count: sayi(r.step_count),
    time_updated: Number.isFinite(zaman) ? zaman : 0
  };
}

export async function antigravityOturumBul(ozetDb = ANTIGRAVITY_SUMMARIES_DB, oturumId = '') {
  if (!oturumId || !fs.existsSync(ozetDb)) return null;
  let db;
  try { db = await sqliteAc(ozetDb); } catch { return null; }
  try {
    const r = db.prepare('select conversation_id, title, step_count, last_modified_time, workspace_uris from conversation_summaries where conversation_id = ?').get(oturumId);
    return r ? antigravityOturumKaydi(r) : null;
  } catch { return null; } finally { db.close(); }
}

export async function antigravitySonOturumBul(ozetDb = ANTIGRAVITY_SUMMARIES_DB, dizin = process.cwd(), saat = 6, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(ozetDb)) return null;
  const kesim = simdi - sayi(saat) * 3600 * 1000;
  let db;
  try { db = await sqliteAc(ozetDb); } catch { return null; }
  try {
    const hedef = normDizin(dizin);
    for (const r of db.prepare('select conversation_id, title, step_count, last_modified_time, workspace_uris from conversation_summaries order by last_modified_time desc limit 100').all()) {
      const kayit = antigravityOturumKaydi(r);
      if (kayit.time_updated < kesim) continue;
      if (kayit.dizinler.some((d) => normDizin(d) === hedef)) return kayit;
    }
    return null;
  } catch { return null; } finally { db.close(); }
}

function antigravityAracCagrisiIsle(tc, araclar, kodDosyalari) {
  const hamAd = String((tc && tc.name) || '?');
  const args = tc && tc.args && typeof tc.args === 'object' ? tc.args : {};
  const ad = hamAd === 'call_mcp_tool' ? antigravityMcpAdiCoz(args, hamAd) : (ANTIGRAVITY_ARAC_ESLEME[hamAd] || hamAd);
  araclarEkle(araclar, ad, { cagri: 1 });
  if (ad !== 'Edit' && ad !== 'Write') return;
  const yol = String(args.Path || args.path || args.file_path || '').replace(/^"|"$/g, '');
  if (kodDosyasiMi(yol)) kodDosyalari.add(yol.toLowerCase());
}

function antigravityTranscriptOku(transcriptYolu) {
  const araclar = {};
  const kodDosyalari = new Set();
  const token = { turn: 0, modelIstegi: 0, aracCagrisi: 0, girdi: 0, cikti: 0, reasoning: 0, cacheOkuma: 0, uzunTurn: 0 };
  let bozuk = 0;
  for (const satir of fs.readFileSync(transcriptYolu, 'utf8').split(/\r?\n/)) {
    if (!satir.trim()) continue;
    let k;
    try { k = JSON.parse(satir); } catch { bozuk++; continue; }
    if (k.type === 'USER_INPUT') token.turn++;
    if (k.type !== 'PLANNER_RESPONSE') continue;
    token.modelIstegi++;
    const cache = sayi(k.cache_read_tokens);
    token.girdi += sayi(k.input_tokens) + cache;
    token.cacheOkuma += cache;
    token.cikti += sayi(k.output_tokens);
    const cagrilar = Array.isArray(k.tool_calls) ? k.tool_calls : [];
    for (const tc of cagrilar) {
      antigravityAracCagrisiIsle(tc, araclar, kodDosyalari);
      token.aracCagrisi++;
    }
  }
  return { durum: 'ok', kaynak: transcriptYolu, araclar, kodDuzenleme: kodDosyalari.size, token, compaction: { toplam: 0 }, bozukKayit: bozuk };
}

async function antigravityStepsOku(dbYolu) {
  const araclar = {};
  const token = { turn: 0, modelIstegi: 0, aracCagrisi: 0, girdi: 0, cikti: 0, reasoning: 0, cacheOkuma: 0, uzunTurn: 0 };
  let db;
  try { db = await sqliteAc(dbYolu); } catch (e) { return { durum: 'destek-yok', kaynak: dbYolu, hata: e instanceof Error ? e.message : String(e) }; }
  try {
    for (const r of db.prepare('select metadata from steps').all()) {
      for (const ad of antigravityAracAdlari(r.metadata)) {
        araclarEkle(araclar, ad, { cagri: 1 });
        token.aracCagrisi++;
      }
    }
    return { durum: 'ok', kaynak: dbYolu, araclar, token, compaction: { toplam: 0 }, bozukKayit: 0 };
  } finally { db.close(); }
}

// Antigravity oturum kapanış ölçümü: transcript.jsonl varsa token + araç + turn sayar; yoksa conversations/<id>.db steps alanından okur.
export async function antigravityOturumOku({ kok = ANTIGRAVITY_KOK, brainKok = ANTIGRAVITY_BRAIN_KOK, oturumId = '' } = {}) {
  if (!oturumId) throw new Error('oturum kimliği gerekli');
  const transcriptYolu = path.join(brainKok, oturumId, '.system_generated', 'logs', 'transcript.jsonl');
  if (fs.existsSync(transcriptYolu)) return antigravityTranscriptOku(transcriptYolu);
  const dbYolu = path.join(kok, oturumId + '.db');
  return fs.existsSync(dbYolu) ? antigravityStepsOku(dbYolu) : kaynakYok(dbYolu, 'Antigravity transcript ve konuşma DB yok');
}

// Antigravity konuşma dosyaları protobuf benzeri ikili adımlar taşır; araç adları metadata call alanından sayılır, token/status kısmi kalır.
export async function antigravityOku(kok = ANTIGRAVITY_KOK, gun = VARSAYILAN_GUN, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(kok)) return kaynakYok(kok, 'Antigravity konuşma dizini yok');
  const kesim = simdi - gun * GUN_MS;
  const dosyalar = fs.readdirSync(kok).filter((ad) => ad.endsWith('.db')).map((ad) => path.join(kok, ad)).filter((yol) => {
    try { return fs.statSync(yol).mtimeMs >= kesim; } catch { return false; }
  });
  const sonuc = { durum: 'kismi', kaynak: kok, konusma: dosyalar.length, step: 0, stepTipleri: {}, araclar: {}, not: 'Protobuf adımlar: araç adları metadata call alanından sayılır; token ve durum ayrıştırma kısmi.' };
  for (const yol of dosyalar) {
    let db;
    try { db = await sqliteAc(yol); } catch { continue; }
    try {
      sonuc.step += sayi((db.prepare('select count(*) n from steps').get() || {}).n);
      for (const r of db.prepare('select step_type tip, count(*) n from steps group by step_type').all()) {
        const anahtar = String(sayi(r.tip));
        sonuc.stepTipleri[anahtar] = (sonuc.stepTipleri[anahtar] || 0) + sayi(r.n);
      }
      for (const r of db.prepare('select metadata from steps').all()) {
        for (const ad of antigravityAracAdlari(r.metadata)) araclarEkle(sonuc.araclar, ad, { cagri: 1 });
      }
    } catch {
      // Bozuk ya da farklı şemalı konuşma dosyası ölçümü düşürmez.
    } finally {
      db.close();
    }
  }
  return sonuc;
}

export function kopruOku(logYolu = KOPRU_LOG, gun = VARSAYILAN_GUN, { simdi = Date.now() } = {}) {
  if (!fs.existsSync(logYolu)) return kaynakYok(logYolu, 'Köprü kullanım kaydı yok');
  const kesim = simdi - gun * GUN_MS;
  const araclar = {};
  let toplam = 0;
  let hata = 0;
  let bozuk = 0;
  // Günlük köprüde rotasyonlu (10 MiB) olduğundan bellek sınırı kabul edilebilir.
  const metin = fs.readFileSync(logYolu, 'utf8');
  for (const satir of metin.split(/\r?\n/)) {
    if (!satir.trim()) continue;
    let k;
    try { k = JSON.parse(satir); } catch { bozuk++; continue; }
    const zaman = Date.parse(k.zaman || '');
    if (!Number.isFinite(zaman) || zaman < kesim) continue;
    const ad = (k.arac || '?') + (k.eylem ? '/' + k.eylem : '');
    if (!araclar[ad]) araclar[ad] = { cagri: 0, hata: 0, bayt: 0, sureMs: 0 };
    const o = araclar[ad];
    o.cagri++;
    o.bayt += sayi(k.bayt);
    o.sureMs += sayi(k.sureMs);
    if (k.hata === true || sayi(k.kod) !== 0) { o.hata++; hata++; }
    toplam++;
  }
  return { durum: 'ok', kaynak: logYolu, toplam, hata, bozukKayit: bozuk, araclar };
}

export function raporMetni(rapor) {
  const satirlar = [];
  satirlar.push('Ölçüm — son ' + rapor.gun + ' gün');
  for (const [ad, p] of Object.entries(rapor.platformlar)) {
    if (p.durum !== 'ok' && p.durum !== 'kismi') {
      satirlar.push(ad + ': ' + p.durum + (p.not ? ' (' + p.not + ')' : ''));
      continue;
    }
    satirlar.push('');
    satirlar.push(ad + ' — ' + p.durum);
    if (p.token && p.token.turn !== undefined) {
      const t = p.token;
      const cachePay = t.girdi ? Math.round((100 * t.cacheOkuma) / t.girdi) : 0;
      satirlar.push('  turn ' + t.turn + ' | model isteği ' + t.modelIstegi + ' | uzun turn ' + t.uzunTurn + ' | token girdi ' + Math.round(t.girdi / 1000000) + 'M (cache %' + cachePay + '), çıktı ' + Math.round(t.cikti / 1000) + 'K, reasoning ' + Math.round(t.reasoning / 1000) + 'K');
      satirlar.push('  en büyük istek ' + t.enBuyukIstek + ' | ortalama ' + t.ortalamaIstek);
    }
    else if (p.token && p.token.istekSayisi !== undefined) {
      const t = p.token;
      if (t.istekSayisi === 0) {
        satirlar.push('  son ' + rapor.gun + ' günde kayıt yok');
      } else {
        const cachePay = t.girdi ? Math.round((100 * t.cacheOkuma) / t.girdi) : 0;
        satirlar.push('  istek ' + t.istekSayisi + ' | büyük istek ' + t.buyukIstek + ' | girdi ' + Math.round(t.girdi / 1000000) + 'M (cache %' + cachePay + '), çıktı ' + Math.round(t.cikti / 1000) + 'K, reasoning ' + Math.round(t.reasoning / 1000) + 'K');
        satirlar.push('  en büyük istek ' + t.enBuyukIstek + ' | ortalama ' + t.ortalamaIstek);
      }
    }
    if (p.araclar) {
      const en = Object.entries(p.araclar).sort((a, b) => b[1].cagri - a[1].cagri).slice(0, 8);
      satirlar.push('  araçlar: ' + en.map(([a, o]) => a + ' ' + o.cagri + (o.hata ? ' (hata ' + o.hata + ')' : '')).join(', '));
    }
    if (p.editNedenleri) {
      const e = p.editNedenleri;
      if (e.okunmadi + e.degisti + e.coklu + e.bulunamadi + e.diger > 0) satirlar.push('  edit nedenleri: okunmadı ' + e.okunmadi + ', değişti ' + e.degisti + ', çoklu ' + e.coklu + ', bulunamadı ' + e.bulunamadi + ', diğer ' + e.diger);
    }
    if (p.bash && p.bash.toplam > 0) satirlar.push('  bash: ' + p.bash.toplam + ' (okuma ' + p.bash.okuma + ', arama ' + p.bash.arama + ', diğer ' + p.bash.diger + '), çıktı ' + kb(p.bash.bayt) + ' KB');
    if (p.compaction) satirlar.push('  compaction: ' + p.compaction.toplam + (p.compaction.otomatik !== undefined ? ' (otomatik ' + p.compaction.otomatik + ', manuel ' + p.compaction.manuel + ')' : ''));
    if (p.step !== undefined) satirlar.push('  konuşma ' + p.konusma + ' | step ' + p.step + (p.not ? ' | ' + p.not : ''));
    if (p.toplam !== undefined) satirlar.push('  çağrı ' + p.toplam + ' | hata ' + p.hata + ' | ' + Object.entries(p.araclar).map(([a, o]) => a + ' ' + o.cagri).join(', '));
  }
  return satirlar.join('\n');
}

async function ana() {
  const { values } = parseArgs({
    options: {
      gun: { type: 'string', default: String(VARSAYILAN_GUN) },
      platform: { type: 'string', default: 'hepsi' },
      json: { type: 'boolean', default: false },
      'zcode-db': { type: 'string', default: ZCODE_DB },
      'opencode-db': { type: 'string', default: OPENCODE_DB },
      'antigravity-kok': { type: 'string', default: ANTIGRAVITY_KOK },
      'antigravity-ozet-db': { type: 'string', default: ANTIGRAVITY_SUMMARIES_DB },
      'antigravity-brain-kok': { type: 'string', default: ANTIGRAVITY_BRAIN_KOK },
      'kopru-log': { type: 'string', default: KOPRU_LOG },
      kapanis: { type: 'boolean', default: false },
      oturum: { type: 'string', default: '' },
      dizin: { type: 'string', default: process.cwd() },
      saat: { type: 'string', default: '6' },
      yardim: { type: 'boolean', default: false }
    }
  });
  if (values.yardim) {
    console.log('Kullanım: node araclar/olcum.mjs [--gun 7] [--platform hepsi|zcode|opencode|antigravity|kopru] [--json]');
    console.log('Kapanış: node araclar/olcum.mjs --kapanis [--oturum <id>] [--dizin <yol>] [--saat 6] [--platform zcode|opencode|antigravity] [--json]');
    return;
  }
  if (values.kapanis) {
    const platform = String(values.platform || 'hepsi');
    if (!['hepsi', 'zcode', 'opencode', 'antigravity'].includes(platform)) {
      console.error('Kapanış: --platform zcode|opencode|antigravity olmalı: ' + platform);
      process.exitCode = 1;
      return;
    }
    const bulunan = await kapanisOturumuBul({
      zcodeDb: values['zcode-db'],
      opencodeDb: values['opencode-db'],
      antigravityOzetDb: values['antigravity-ozet-db'],
      oturum: values.oturum,
      dizin: values.dizin,
      saat: Number(values.saat) || 6,
      platform
    });
    if (!bulunan) {
      console.error('Kapanış: oturum bulunamadı (' + (values.oturum || values.dizin) + '); --oturum <id> ver.');
      process.exitCode = 1;
      return;
    }
    const sonuc = bulunan.platform === 'opencode'
      ? await opencodeOturumOku(values['opencode-db'], bulunan.oturum.id)
      : bulunan.platform === 'antigravity'
        ? await antigravityOturumOku({ kok: values['antigravity-kok'], brainKok: values['antigravity-brain-kok'], oturumId: bulunan.oturum.id })
        : await zcodeOturumOku(values['zcode-db'], bulunan.oturum.id);
    if (sonuc.durum !== 'ok') {
      console.error('Kapanış: ' + (sonuc.hata || sonuc.not || sonuc.durum));
      process.exitCode = 1;
      return;
    }
    if (values.json) console.log(JSON.stringify({ platform: bulunan.platform, oturum: bulunan.oturum, olcum: sonuc }, null, 2));
    else console.log(kapanisMetni(bulunan.oturum, sonuc, bulunan.platform));
    return;
  }
  const gun = Math.max(0, Number(values.gun) || VARSAYILAN_GUN);
  const istenen = String(values.platform || 'hepsi');
  const platformlar = {};
  const guvenli = async (ad, fn) => { try { return await fn(); } catch (e) { return { durum: 'hata', kaynak: ad, hata: e instanceof Error ? e.message : String(e) }; } };
  if (istenen === 'hepsi' || istenen === 'zcode') platformlar.zcode = await guvenli('zcode', () => zcodeOku(values['zcode-db'], gun));
  if (istenen === 'hepsi' || istenen === 'opencode') platformlar.opencode = await guvenli('opencode', () => opencodeOku(values['opencode-db'], gun));
  if (istenen === 'hepsi' || istenen === 'antigravity') platformlar.antigravity = await guvenli('antigravity', () => antigravityOku(values['antigravity-kok'], gun));
  if (istenen === 'hepsi' || istenen === 'kopru' || istenen === 'dsh') platformlar.kopru = await guvenli('kopru', () => kopruOku(values['kopru-log'], gun));
  const rapor = { gun, olcumZamani: new Date().toISOString(), platformlar };
  if (values.json) console.log(JSON.stringify(rapor, null, 2));
  else console.log(raporMetni(rapor));
}

function ayniDosyaMi(a, b) {
  const norm = (x) => { try { return fs.realpathSync(x); } catch { return path.resolve(x); } };
  const ka = norm(a), kb = norm(b);
  return process.platform === 'win32' || process.platform === 'darwin' ? ka.toLowerCase() === kb.toLowerCase() : ka === kb;
}

if (process.argv[1] && ayniDosyaMi(process.argv[1], fileURLToPath(import.meta.url))) {
  ana().catch((e) => {
    console.error('Ölçüm hatası: ' + (e instanceof Error ? e.message : String(e)));
    process.exit(1);
  });
}
