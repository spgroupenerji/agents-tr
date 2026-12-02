import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ARAC_ADLARI, aracKomutu, yerelAraclar } from './yerel-cekirdek.mjs';

export const SURUM = '1.0.0';
export const TALIMAT = 'Bu sunucu depo araçlarının yerel yüzeyidir. Kod değişikliğine başlamadan `ripwire` (eylem: kod_ara) ile doğru dosyaları bul; değişiklik bitince `ripwire` (kapi) ile test kapısını geç; commit öncesi `trail` (kontrol) çalıştır. Kullanıcı düzeltmesi, elenen yol ya da güç karar anlarında `trail` (not) yaz. `dizin` verilmezse çalışma dizini kullanılır; çıktılar kısaltılır, `tam: true` tam çıktı verir.';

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
  }
]);

const araclar = yerelAraclar();

function yaz(nesne) {
  process.stdout.write(JSON.stringify(nesne) + '\n');
}

async function isle(mesaj) {
  const { method, params } = mesaj;
  if (method === 'initialize') {
    return {
      protocolVersion: params && typeof params.protocolVersion === 'string' ? params.protocolVersion : '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'agents-tr-yerel-araclar', version: SURUM },
      instructions: TALIMAT
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: ARACLAR };
  if (method === 'tools/call') {
    const ad = params && params.name;
    const argumanlar = (params && params.arguments) || {};
    if (!ARACLAR.some((a) => a.name === ad)) throw new Error('Bilinmeyen araç: ' + ad);
    try {
      const sonuc = ad === 'yerel_durum' ? await araclar.durum() : ad === 'ripwire' ? await araclar.ripwire(argumanlar) : await araclar.trail(argumanlar);
      const metin = ad === 'yerel_durum' ? JSON.stringify(sonuc, null, 2) : 'arac: ' + sonuc.arac + '\neylem: ' + sonuc.eylem + '\nkod: ' + sonuc.kod + '\n---\n' + sonuc.cikti;
      return { content: [{ type: 'text', text: metin }] };
    } catch (e) {
      return { content: [{ type: 'text', text: e instanceof Error ? e.message : String(e) }], isError: true };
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

function ana() {
  if (process.argv.includes('--kendini-dene')) {
    kendiniDene();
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
