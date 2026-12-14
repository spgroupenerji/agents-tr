import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ARAC_ADLARI, aracKomutu, hazirlikOlc, yerelAraclar } from './yerel-cekirdek.mjs';

export const SURUM = '1.0.0';
export const KULLANIM_YOLU = process.env.YEREL_KULLANIM_YOLU || path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'yerel-araclar.jsonl');
// Tetikleyici tek kaynaktır: şemayı tam gönderen platformda MCP `instructions`, şemayı erteleleyen ZCode'da SessionStart kancası aynı metni taşır.
export const TALIMAT = 'Bu sunucu depo araçlarının yerel yüzeyidir. Görev başında yalnız dokunacağın araçların varlığını `yerel_durum` ile doğrula; `yok` ise 4.8 uygulanır (dur, onay iste). `canli-dogrulanmadi` işaretini MCP araç listesi ya da `dogrula --canli` ile doğrula; doğrulanamıyorsa düşen kanıtı raporla.' +
  ' Karar anları: depoya yabancıysan `trail` (harita); geçişli çağrı grafi (derinlik > 1) için `trail` (cagri); kesin LSP referansı/yeniden adlandırma için serena `find_symbol`/`find_referencing_symbols`/`rename_symbol`; etki alanı/test seçimi için `ripwire` (etki, test_sec); değişiklik öncesi `ripwire` (kod_ara), sonrası `ripwire` (kapi); commit öncesi `trail` (kontrol); kullanıcı düzeltmesi/elenen yol/güç kararında `trail` (not).' +
  ' Dosya içeriğini okuma/arama için Bash (cat/sed/head/tail/grep/rg) yerine Read/Grep/ripwire/trail kullan; derleme, test, git ve süreç işleri Bash\'te kalır.' +
  ' Her Edit öncesi dosyayı Read ile oku; Bash ya da dış değişiklik sonrası tekrar Read et.' +
  ' Proje bazlı araç kurulumu: `node ~/.agents/agents-tr/proje-kur.mjs liste`; kurulum `kur <ad> --proje <dizin>`.' +
  ' 100 model isteği veya 300K bağlam eşiğinde dur; kısa devir özeti yaz ve yeni oturum/handoff iste.';
// ZCode araç şemalarını erteler (bağlamda yalnız adlar) ve MCP instructions'ı modele iletmez (2026-12-02 oturum ölçümü); kancaya özgü satır buradadır.
const KANCA_TALIMAT = 'ZCode bu araçların şemasını erteler: ilk kullanımdan önce ToolSearch ile yükle (`select:mcp__yerel-araclar__ripwire,mcp__yerel-araclar__trail,mcp__yerel-araclar__yerel_durum`).' +
  ' Serena ZCode\'da tools modundadır: `select:mcp__serena__find_symbol,mcp__serena__get_symbols_overview,mcp__serena__find_referencing_symbols,mcp__serena__rename_symbol` yükle; `serena_repl` yoktur.';

// Modül yolu çalışma anında çözülür: kopya ~/.agents/agents-tr/yerel/ altında olduğundan sabit yol yazılamaz.
export function talimatMetni({ kanca = false } = {}) {
  const modul = new URL('./araclar.mjs', import.meta.url).href;
  const satirlar = [TALIMAT, 'Code-mode: aynı işlevler `' + modul + '` modülünde (kodAra, etki, testSec, kapi, oneri, harita, cagri, kontrol, notYaz); betik içinde çağır, çıktıyı betikte filtrele.'];
  if (kanca) satirlar.push(KANCA_TALIMAT);
  return satirlar.join('\n');
}

export const ARACLAR = Object.freeze([
  {
    name: 'yerel_durum',
    description: 'Yerel araç köprüsünün durumu ve görev başı hazırlık kanıtı: ripwire/trail/serena/superpowers/proje-kur için var|yok|kismi|proje-yok|canli-dogrulanmadi. Statik varlık canlı MCP/LSP el sıkışması yerine geçmez; yok ise 4.8 uygulanır, canli-dogrulanmadi ise MCP araç listesi ya da dogrula --canli ile doğrulanır.',
    inputSchema: {
      type: 'object',
      properties: {
        dizin: { type: 'string', description: 'Hazırlık kontrolünde proje kökü, mutlak yol; verilmezse çalışma dizini' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'ripwire',
    description: 'Kod keşfi ve kalite kapısı (ripwire). Kod değişikliğine başlamadan doğru dosyaları bul (kod_ara), değişikliğin etkisini gör (etki), test seç (test_sec), commit/PR öncesi kapıyı geç (kapi; çıkış 4 = kapsanmayan etki, hata değil), hangi komutu kullanacağını bilmiyorsan oneri.',
    inputSchema: {
      type: 'object',
      properties: {
        eylem: { type: 'string', enum: ['kod_ara', 'etki', 'test_sec', 'kapi', 'oneri'], description: 'kod_ara/oneri: görev metni; etki: sembol; test_sec: dosyalar; kapi: dosyalar (isteğe bağlı, boşsa git diff)' },
        gorev: { type: 'string', description: 'kod_ara ve oneri için görev metni (en çok 2000 karakter)' },
        sembol: { type: 'string', description: 'etki için sembol (Class.method ya da ad)' },
        dosyalar: { type: 'array', items: { type: 'string' }, description: 'test_sec/kapi için değişen dosyalar (en çok 20)' },
        dizin: { type: 'string', description: 'depo kökü, mutlak yol; verilmezse çalışma dizini' },
        tam: { type: 'boolean', description: 'kısaltmadan tam çıktı (kanıt gerektiren sayı/liste için)' }
      },
      required: ['eylem'],
      additionalProperties: false
    }
  },
  {
    name: 'trail',
    description: 'Depo haritası ve koda bağlı öğrenme (Trail-Code). Depoya yabancıyken harita (harita; grafik yoksa bir kez inşa eder), bir sembolün çağrıları (cagri), commit öncesi öğrenme kontrolü (kontrol), kullanıcı düzeltmesi/elenen yol/güç karar anında not (not).',
    inputSchema: {
      type: 'object',
      properties: {
        eylem: { type: 'string', enum: ['harita', 'cagri', 'kontrol', 'not'], description: 'harita: depo haritası; cagri: sembol çağrıları; kontrol: dal diff\'i öğrenmelere karşı; not: learning yaz. Verilmezse baslik/metin → not, sembol → cagri.' },
        sembol: { type: 'string', description: 'cagri için sembol (Class.method ya da ad)' },
        derinlik: { type: 'integer', minimum: 1, maximum: 10, description: 'cagri için geçişli derinlik (varsayılan 1)' },
        yon: { type: 'string', enum: ['in', 'out'], description: 'cagri için yön: in = çağıranlar, out = çağrılanlar' },
        baslik: { type: 'string', description: 'not için başlık (en çok 200 karakter)' },
        metin: { type: 'string', description: 'not için gövde: Decided / Tried and ruled out / Watch out' },
        kisisel: { type: 'boolean', description: 'not için: ~/.trail içinde tut, depoya yazma' },
        dizin: { type: 'string', description: 'depo kökü, mutlak yol; verilmezse çalışma dizini' },
        tam: { type: 'boolean', description: 'kısaltmadan tam çıktı' }
      },
      additionalProperties: false
    }
  }
]);

const araclar = yerelAraclar();

function yaz(nesne) {
  process.stdout.write(JSON.stringify(nesne) + '\n');
}

// Ölçüm kaydı yalnız çağrı üst verisidir: araç, eylem, çıkış kodu, çıktı baytı, süre ve platform.
// Mesaj, dosya içeriği ya da kullanıcı verisi yazılmaz; kayıt yazılamazsa araç çağrısı düşmez.
const KULLANIM_SINIRI_BAYT = 10 * 1024 * 1024;
function kullanimYaz(kayit) {
  if (process.env.YEREL_KULLANIM === '0') return;
  try {
    fs.mkdirSync(path.dirname(KULLANIM_YOLU), { recursive: true });
    // Rotasyon: günlük 10 MiB'ı aşarsa bir tur geriye kaydırılır; sınırsız büyüme engellenir.
    try {
      const st = fs.statSync(KULLANIM_YOLU);
      if (st.size > KULLANIM_SINIRI_BAYT) fs.renameSync(KULLANIM_YOLU, KULLANIM_YOLU + '.1');
    } catch { /* dosya yoksa sorun değil */ }
    fs.appendFileSync(KULLANIM_YOLU, JSON.stringify(kayit) + '\n', 'utf8');
  } catch (e) {
    process.stderr.write('[yerel-araclar] kullanım kaydı yazılamadı: ' + (e instanceof Error ? e.message : String(e)) + '\n');
  }
}

function kullanimKaydi(ad, eylem, bas, kod, metin, hata) {
  return { zaman: new Date().toISOString(), arac: ad, eylem, kod, bayt: Buffer.byteLength(metin, 'utf8'), sureMs: Date.now() - bas, hata, platform: process.env.YEREL_PLATFORM || '', pid: process.pid };
}

async function isle(mesaj) {
  const { method, params } = mesaj;
  if (method === 'initialize') {
    return {
      protocolVersion: params && typeof params.protocolVersion === 'string' ? params.protocolVersion : '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'agents-tr-yerel-araclar', version: SURUM },
      instructions: talimatMetni()
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: ARACLAR };
  if (method === 'tools/call') {
    const ad = params && params.name;
    const argumanlar = (params && params.arguments) || {};
    if (!ARACLAR.some((a) => a.name === ad)) throw new Error('Bilinmeyen araç: ' + ad);
    const bas = Date.now();
    try {
      const sonuc = ad === 'yerel_durum' ? await araclar.durum(argumanlar) : ad === 'ripwire' ? await araclar.ripwire(argumanlar) : await araclar.trail(argumanlar);
      const metin = ad === 'yerel_durum' ? JSON.stringify(sonuc, null, 2) : 'arac: ' + sonuc.arac + '\neylem: ' + sonuc.eylem + '\nkod: ' + sonuc.kod + '\n---\n' + sonuc.cikti;
      if (ad !== 'yerel_durum') kullanimYaz(kullanimKaydi(ad, sonuc.eylem || argumanlar.eylem || '', bas, sonuc.kod, metin, false));
      return { content: [{ type: 'text', text: metin }] };
    } catch (e) {
      const metin = e instanceof Error ? e.message : String(e);
      kullanimYaz(kullanimKaydi(ad, argumanlar.eylem || '', bas, -1, metin, true));
      return { content: [{ type: 'text', text: metin }], isError: true };
    }
  }
  const hata = new Error('Bilinmeyen yöntem: ' + method);
  hata.kod = -32601;
  throw hata;
}

function kendiniDene() {
  const durum = {};
  for (const ad of ARAC_ADLARI) durum[ad] = Boolean(aracKomutu(ad));
  yaz({ surum: SURUM, araclar: ARACLAR.map((a) => a.name), ...durum, calismaDizini: process.cwd(), hazirlik: hazirlikOlc({ dizin: process.cwd() }) });
}

// SessionStart kancası: olay stdin'den okunur (boru açık kalmasın), talimat additionalContext olarak döner; bozuk girdi kancayı düşürmez, varsayılan olay kullanılır.
const KANCA_GIRDI_SINIRI_BAYT = 64 * 1024;
const KANCA_DEADLINE_MS = 5000;
async function talimatYaz() {
  let ham = '';
  process.stdin.setEncoding('utf8');
  const baslangic = Date.now();
  for await (const parca of process.stdin) {
    ham += parca;
    if (ham.length > KANCA_GIRDI_SINIRI_BAYT || Date.now() - baslangic > KANCA_DEADLINE_MS) {
      process.stderr.write('[yerel-araclar] kanca girdisi sınır aştı, varsayılan olay kullanıldı\n');
      break;
    }
  }
  let girdi = {};
  try {
    girdi = ham.trim() ? JSON.parse(ham.trim()) : {};
  } catch (e) {
    process.stderr.write('[yerel-araclar] kanca girdisi JSON değil, varsayılan olay kullanıldı: ' + (e instanceof Error ? e.message : String(e)) + '\n');
  }
  const olay = typeof (girdi && girdi.hook_event_name) === 'string' ? girdi.hook_event_name : 'SessionStart';
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: olay, additionalContext: talimatMetni({ kanca: true }) } }) + '\n');
}

function ana() {
  if (process.argv.includes('--kendini-dene')) {
    kendiniDene();
    return;
  }
  if (process.argv.includes('--talimat')) {
    talimatYaz().catch((e) => {
      process.stderr.write('[yerel-araclar] talimat yazılamadı, varsayılan olay kullanıldı: ' + (e instanceof Error ? e.message : String(e)) + '\n');
      try { process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: talimatMetni({ kanca: true }) } }) + '\n'); } catch { /* stdout da kapalıysa çık */ }
    });
    return;
  }
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let kuyruk = Promise.resolve();
  const SATIR_SINIRI_BAYT = 1024 * 1024;
  rl.on('line', (satir) => {
    const metin = satir.trim();
    if (!metin) return;
    if (Buffer.byteLength(metin, 'utf8') > SATIR_SINIRI_BAYT) {
      kuyruk = kuyruk.then(() => yaz({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'satır sınırı aşıldı' } })).catch(() => Promise.resolve());
      return;
    }
    kuyruk = kuyruk.then(async () => {
      let mesaj;
      try {
        mesaj = JSON.parse(metin);
      } catch {
        yaz({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON çözülemedi' } });
        return;
      }
      if (!mesaj || typeof mesaj !== 'object' || mesaj.id === undefined || mesaj.id === null) return;
      try {
        yaz({ jsonrpc: '2.0', id: mesaj.id, result: await isle(mesaj) });
      } catch (e) {
        yaz({ jsonrpc: '2.0', id: mesaj.id, error: { code: Number.isInteger(e.kod) ? e.kod : -32603, message: e instanceof Error ? e.message : String(e) } });
      }
    }).catch(() => Promise.resolve());
  });
  rl.on('close', () => {
    kuyruk = kuyruk.then(() => process.exit(0)).catch(() => process.exit(0));
  });
}

function ayniDosyaMi(a, b) {
  const norm = (x) => { try { return fs.realpathSync(x); } catch { return path.resolve(x); } };
  const ka = norm(a), kb = norm(b);
  return process.platform === 'win32' || process.platform === 'darwin' ? ka.toLowerCase() === kb.toLowerCase() : ka === kb;
}

if (process.argv[1] && ayniDosyaMi(process.argv[1], fileURLToPath(import.meta.url))) ana();
