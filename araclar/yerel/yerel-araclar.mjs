import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ARAC_ADLARI, aracKomutu, yerelAraclar } from './yerel-cekirdek.mjs';

export const SURUM = '1.0.0';
export const KULLANIM_YOLU = process.env.YEREL_KULLANIM_YOLU || path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'yerel-araclar.jsonl');
// Tetikleyici tek kaynaktır: şemayı tam gönderen platformda MCP `instructions`, şemayı erteleleyen ZCode'da SessionStart kancası aynı metni taşır.
export const TALIMAT = 'Bu sunucu depo araçlarının yerel yüzeyidir. Karar anları: depoya yabancıysan ya da bir sembolün çağıranlarını göreceksen `trail` (harita, cagri); kod değişikliğine başlamadan `ripwire` (kod_ara) ile doğru dosyaları bul, değişikliğin ulaştığı yeri `ripwire` (etki) ile gör; değişiklik bitince `ripwire` (kapi) ile test kapısını geç; commit öncesi `trail` (kontrol) çalıştır; kullanıcı düzeltmesi, elenen yol ya da güç karar anında `trail` (not) yaz. `dizin` verilmezse çalışma dizini kullanılır; çıktılar kısaltılır, `tam: true` tam çıktı verir.' +
  ' Dosya içeriğini okuma/arama için Bash (cat/sed/head/tail/grep/rg) yerine Read/Grep/ripwire/trail kullan; derleme, test, git ve süreç işleri Bash\'te kalır.' +
  ' Her Edit öncesi dosyayı Read ile oku; Bash ya da dış değişiklik sonrası tekrar Read et.' +
  ' Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde önce `node ~/.agents/agents-tr/kategori.mjs ac kod-gorev` çalıştır ve serena\'yı kullan.' +
  ' Kapalı MCP kategorisi gerektiğinde `kategori` aracıyla `durum`/`ac` çağır; CLI varsa CLI kullan.' +
  ' 100 model isteği veya 300K bağlam eşiğinde dur; kısa devir özeti yaz ve yeni oturum/handoff iste.';
// ZCode araç şemalarını erteler (bağlamda yalnız adlar) ve MCP instructions'ı modele iletmez (2026-12-02 oturum ölçümü); kancaya özgü satır buradadır.
const KANCA_TALIMAT = 'ZCode bu araçların şemasını erteler: ilk kullanımdan önce ToolSearch ile yükle (`select:mcp__yerel-araclar__ripwire,mcp__yerel-araclar__trail,mcp__yerel-araclar__yerel_durum`).';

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
    description: 'Yerel araç köprüsünün durumu: ripwire ve trail bulunuyor mu, sürümleri ne, çalışma dizini neresi. Bir araç "bulunamadı" derse kurulum satırını (KURULUM.md) kontrol et; araç yokken iş yapma.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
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
        eylem: { type: 'string', enum: ['harita', 'cagri', 'kontrol', 'not'], description: 'harita: depo haritası; cagri: sembol çağrıları; kontrol: dal diff\'i öğrenmelere karşı; not: learning yaz' },
        sembol: { type: 'string', description: 'cagri için sembol (Class.method ya da ad)' },
        derinlik: { type: 'integer', minimum: 1, maximum: 10, description: 'cagri için geçişli derinlik (varsayılan 1)' },
        yon: { type: 'string', enum: ['in', 'out'], description: 'cagri için yön: in = çağıranlar, out = çağrılanlar' },
        baslik: { type: 'string', description: 'not için başlık (en çok 200 karakter)' },
        metin: { type: 'string', description: 'not için gövde: Decided / Tried and ruled out / Watch out' },
        kisisel: { type: 'boolean', description: 'not için: ~/.trail içinde tut, depoya yazma' },
        dizin: { type: 'string', description: 'depo kökü, mutlak yol; verilmezse çalışma dizini' },
        tam: { type: 'boolean', description: 'kısaltmadan tam çıktı' }
      },
      required: ['eylem'],
      additionalProperties: false
    }
  },
  {
    name: 'kategori',
    description: 'Kapalı MCP kategorilerini listeler, açar ve kapatır (tarayici, ofis, baglam, kod-gorev, video, tersine-muhendislik, seo-geo, oyun). Görevde gereken MCP kapalıysa önce durum, sonra ac çağır; MCP değişikliği ajan yeniden başlatılınca yüklenir. Beceri paketleri ayrıdır: `skills-yukle` ile depoya yüklenir.',
    inputSchema: {
      type: 'object',
      properties: {
        eylem: { type: 'string', enum: ['durum', 'ac', 'kapat'], description: 'durum: kategori ve MCP durumları; ac/kapat: kategoriyi aç/kapat' },
        kategori: { type: 'string', description: 'ac/kapat için kategori adı (ör. tarayici, ofis, kod-gorev)' },
        tam: { type: 'boolean', description: 'kısaltmadan tam çıktı' }
      },
      required: ['eylem'],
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
function kullanimYaz(kayit) {
  if (process.env.YEREL_KULLANIM === '0') return;
  try {
    fs.mkdirSync(path.dirname(KULLANIM_YOLU), { recursive: true });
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
      const sonuc = ad === 'yerel_durum' ? await araclar.durum() : ad === 'ripwire' ? await araclar.ripwire(argumanlar) : ad === 'trail' ? await araclar.trail(argumanlar) : await araclar.kategori(argumanlar);
      const metin = ad === 'yerel_durum' ? JSON.stringify(sonuc, null, 2) : 'arac: ' + sonuc.arac + '\neylem: ' + sonuc.eylem + '\nkod: ' + sonuc.kod + '\n---\n' + sonuc.cikti;
      if (ad !== 'yerel_durum') kullanimYaz(kullanimKaydi(ad, argumanlar.eylem || '', bas, sonuc.kod, metin, false));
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
  yaz({ surum: SURUM, araclar: ARACLAR.map((a) => a.name), ...durum, calismaDizini: process.cwd() });
}

// SessionStart kancası: olay stdin'den okunur (boru açık kalmasın), talimat additionalContext olarak döner; bozuk girdi kancayı düşürmez, varsayılan olay kullanılır.
async function talimatYaz() {
  let ham = '';
  process.stdin.setEncoding('utf8');
  for await (const parca of process.stdin) ham += parca;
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
    talimatYaz();
    return;
  }
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let kuyruk = Promise.resolve();
  rl.on('line', (satir) => {
    const metin = satir.trim();
    if (!metin) return;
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
    });
  });
  rl.on('close', () => {
    kuyruk = kuyruk.then(() => process.exit(0));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) ana();
