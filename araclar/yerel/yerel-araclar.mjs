import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ARAC_ADLARI, aracKomutu, hazirlikOlc, ogrenmeleriOku, serenaProjeDurumu, yerelAraclar } from './yerel-cekirdek.mjs';

export const SURUM = '1.0.0';
export const KULLANIM_YOLU = process.env.YEREL_KULLANIM_YOLU || path.join(os.homedir(), '.agents', 'agents-tr', 'kullanim', 'yerel-araclar.jsonl');

// Talimat tek kaynaktır: arac-talimati.md'nin Türkçe bölümü. Önce betiğin kendi dizini (çalışma zamanı kopyası: ~/.agents/agents-tr/yerel/), sonra depo yolu aranır.
const TALIMAT_BASLIGI = '## Türkçe — köprü talimatı';
const TALIMAT_ADAYLARI = [
  ['betik dizinindeki arac-talimati.md', (dizin) => path.join(dizin, 'arac-talimati.md')],
  ['../../01-yuklenecekler/arac-talimati.md', (dizin) => path.join(dizin, '..', '..', '01-yuklenecekler', 'arac-talimati.md')],
];

// Araç sırasının tek statik kaynağı İngilizce kural bloğudur; Türkçe bölüm sıra/basamak yinelemesi taşıyamaz.
const TALIMAT_YINELEME_DESENI = /(^|\n)#{2,6}\s*Araç sırası|\*\*Araç sırası\*\*/;
const TALIMAT_YINELEME_IFADESI = 'Yapısal erişim basamakları';

export function talimatYinelemeHatasi(metin) {
  if (TALIMAT_YINELEME_DESENI.test(metin) || metin.includes(TALIMAT_YINELEME_IFADESI)) return 'Türkçe bölüm araç sırasını yineleyemez: "Araç sırası" başlığı ve "Yapısal erişim basamakları" yalnız İngilizce kural bloğunda (## Tool order (agents-tr)) bulunur.';
  return '';
}

// Bölümü dolu olan dosyanın metnini döndürür; okunamayan ya da bölümü eksik dosya boş dizgi verir.
function talimatBolumu(yol) {
  let ham;
  try { ham = fs.readFileSync(yol, 'utf8'); } catch { return ''; }
  const baslangic = ham.indexOf(TALIMAT_BASLIGI);
  if (baslangic < 0) return '';
  const son = ham.indexOf('\n## ', baslangic);
  return ham.slice(baslangic + TALIMAT_BASLIGI.length, son < 0 ? ham.length : son).trim();
}

export function talimatMetni({ betikDizini = path.dirname(fileURLToPath(import.meta.url)) } = {}) {
  for (const [, coz] of TALIMAT_ADAYLARI) {
    const metin = talimatBolumu(coz(betikDizini));
    if (metin) {
      const yineleme = talimatYinelemeHatasi(metin);
      if (yineleme) throw new Error(yineleme);
      return metin;
    }
  }
  throw new Error('Talimat dosyası bulunamadı: "' + TALIMAT_BASLIGI + '" bölümü dolu olan arac-talimati.md şu yollardan birinde olmalı: ' + TALIMAT_ADAYLARI.map(([aciklama]) => aciklama).join(' ya da '));
}

// Repo kökü: cwd'den yukarı ilk .git (dizin ya da dosya) olan dizin; cwd yoksa ya da repo dışındaysa null.
function repoKoku(cwd) {
  let dizin = path.resolve(cwd);
  try {
    if (!fs.statSync(dizin).isDirectory()) return null;
  } catch {
    return null;
  }
  while (true) {
    if (fs.existsSync(path.join(dizin, '.git'))) return dizin;
    const ust = path.dirname(dizin);
    if (ust === dizin) break;
    dizin = ust;
  }
  // .git yoksa yalnız başlangıç dizini proje sayılır (içinde .trail ya da .serena varsa); üst dizinlerde bu işaretler aranmaz, ev dizini yanlışlıkla proje sayılmasın.
  for (const iz of ['.trail', '.serena']) if (fs.existsSync(path.join(path.resolve(cwd), iz))) return path.resolve(cwd);
  return null;
}

// Oturumun ilk görülme zamanı: <home>/.agents/agents-tr/kullanim/oturum/<kimlik>.json; varsa korunur, hiç ezilmez; yazılamazsa null ve stderr uyarısı.
function oturumIzle(girdi, home, simdi) {
  const kimlik = typeof girdi.session_id === 'string' ? girdi.session_id : '';
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(kimlik)) return null;
  const dizin = path.join(home, '.agents', 'agents-tr', 'kullanim', 'oturum');
  const dosya = path.join(dizin, kimlik + '.json');
  try {
    if (fs.existsSync(dosya)) {
      const kayit = JSON.parse(fs.readFileSync(dosya, 'utf8'));
      if (kayit && typeof kayit.ilkGorulme === 'string' && !Number.isNaN(Date.parse(kayit.ilkGorulme))) return kayit.ilkGorulme;
    }
    const ilk = simdi.toISOString();
    fs.mkdirSync(dizin, { recursive: true });
    try {
      fs.writeFileSync(dosya, JSON.stringify({ ilkGorulme: ilk }) + '\n', { encoding: 'utf8', flag: 'wx' });
    } catch (e) {
      if (!e || e.code !== 'EEXIST') throw e;
    }
    return ilk;
  } catch (e) {
    process.stderr.write('[yerel-araclar] oturum kaydı yazılamadı: ' + (e instanceof Error ? e.message : String(e)) + '\n');
    return null;
  }
}

// ZCode kancaları yalnız oturum açılışında okunur: yapılandırma ilk görülmeden sonra değiştiyse açılış dışı olaylarda yeniden başlatma uyarısı verilir.
function kancalarSonradanDegisti(girdi, home, ilkGorulme) {
  if (!ilkGorulme) return false;
  const olayTuru = typeof girdi.source === 'string' && girdi.source ? girdi.source : (typeof girdi.phase === 'string' ? girdi.phase : '');
  if (olayTuru === 'startup') return false;
  try {
    return fs.statSync(path.join(home, '.zcode', 'cli', 'config.json')).mtimeMs > Date.parse(ilkGorulme);
  } catch {
    return false;
  }
}

function kancaGirdisiCoz(girdi) {
  const veri = girdi !== null && typeof girdi === 'object' && !Array.isArray(girdi) ? girdi : {};
  // ZCode girdisi hookEventName'i yayılımla, hook_event_name'i takma adla ikisi birden taşır; Antigravity yalnız camelCase ya da workspacePaths gönderir.
  const antigravity = Array.isArray(veri.workspacePaths) || (Object.hasOwn(veri, 'hookEventName') && !Object.hasOwn(veri, 'hook_event_name'));
  const olay = typeof veri.hook_event_name === 'string' && veri.hook_event_name
    ? veri.hook_event_name
    : (typeof veri.hookEventName === 'string' && veri.hookEventName ? veri.hookEventName : 'SessionStart');
  const calismaAdayi = Array.isArray(veri.workspacePaths) ? veri.workspacePaths.find((y) => typeof y === 'string' && path.isAbsolute(y.trim())) : '';
  const cwd = typeof veri.cwd === 'string' && veri.cwd.trim() ? veri.cwd : (calismaAdayi || process.cwd());
  return { veri, antigravity, olay, cwd };
}

// Oturum açılış canlı bloğu: ölçülen hazırlık, yönlendirme ve kanca tazeliği; additionalContext = canlı blok + boş satır + talimat bölümü.
export function kancaCiktisi(girdi, { home = os.homedir(), bul, simdi = new Date(), env = process.env, platform = process.platform } = {}) {
  const { veri, antigravity, olay, cwd } = kancaGirdisiCoz(girdi);
  const kok = repoKoku(cwd);
  // Çalışma dizini repo değilse (ör. üst klasör açılmışsa) altındaki ilk git reposu ölçülür.
  const altKok = kok ? null : altRepoBul(cwd);
  const olcumDizini = kok || altKok || cwd;
  const hazirlik = hazirlikOlc({ home, dizin: olcumDizini, bul, env, platform });
  const parca = (ad, etiket) => {
    const k = hazirlik.kanit.find((x) => x.ad === ad) || { durum: 'yok', not: 'ölçülmedi' };
    return etiket + ' `' + k.durum + '` — ' + k.not;
  };
  const satirlar = ['## Bu oturum için hazırlık'];
  if (!kok) {
    if (altKok) satirlar.push('- Çalışma dizini `' + cwd + '` bir repo değil; alttaki repo `' + altKok + '` için ölçüldü — oturumu repo kökünde aç.');
    else satirlar.push('- Çalışma dizini `' + cwd + '` bir repo değil: yapısal araçlar repoyu göremez; oturumu repo kökünde aç.');
  }
  satirlar.push('- Hazır olanlar (' + olcumDizini + ') — yapısal: ' + [parca('trail', 'kod aracı'), parca('serena', 'dil sunucusu'), parca('ripwire', 'kapsam aracı')].join('; ') + '.');
  satirlar.push('- Destek: ' + [parca('superpowers', 'superpowers'), parca('proje-kur', 'proje-kur')].join('; ') + '.');
  for (const uyari of hazirlik.uyarilar || []) satirlar.push('- UYARI: ' + uyari + '.');
  satirlar.push('- Yönlendirme: ' + hazirlik.yonlendirme + '.');
  const kanitDurumu = (ad) => (hazirlik.kanit.find((x) => x.ad === ad) || {}).durum;
  if (kanitDurumu('ripwire') === 'var' || ['indeksli', 'indeksiz', 'proje-yok'].includes(kanitDurumu('trail'))) {
    satirlar.push('- Değişiklik kapıları (basamaktan bağımsız): köprü `ripwire` — `etki`/`test_sec` → commit/PR öncesi `kapi` (kod aramada Trail yoksa `kod_ara`); karar/grafik ve commit öncesi denetim — köprü `trail` (`oku`, `not`, `kontrol`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`).');
  }
  satirlar.push('- MCP araç şemaları oturumda ertelenmişse kullanmadan önce araç aramayla yükle (`mcp__serena__*`, `mcp__yerel-araclar__ripwire`, `mcp__yerel-araclar__trail`, `mcp__context-mode__ctx_execute`/`ctx_search`).');
  const ilkGorulme = antigravity ? null : oturumIzle(veri, home, simdi);
  if (!antigravity && kancalarSonradanDegisti(veri, home, ilkGorulme)) satirlar.push("- Kancalar bu oturum başladıktan sonra değişti: ZCode'u yeniden başlatmadan etkin olmaz.");
  const ogrenme = ogrenmeleriOku(olcumDizini, { home, maksBayt: 2000 });
  const ogrenmeBloku = ogrenme.toplam ? '\n\n## Aktif kararlar (.trail/learnings)\n' + ogrenme.metin : '';
  return { hookEventName: olay, platform: antigravity ? 'antigravity' : 'zcode', additionalContext: satirlar.join('\n') + ogrenmeBloku + '\n\n' + talimatMetni() };
}

// Çalışma dizininin bir alt düzeyindeki ilk git reposunu bulur (üst klasör açılmış oturumlar için); yoksa null.
function altRepoBul(ustDizin) {
  let girdiler;
  try {
    girdiler = fs.readdirSync(ustDizin, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const g of [...girdiler].sort((a, b) => a.name.localeCompare(b.name))) {
    if (!g.isDirectory() || g.name.startsWith('.') || g.name === 'node_modules') continue;
    const yol = path.join(ustDizin, g.name);
    if (fs.existsSync(path.join(yol, '.git'))) return yol;
  }
  return null;
}

// Düzen kapısının kapsadığı kod dosyası uzantıları; belge/yapılandırma dosyaları kapıya girmez.
const KAPI_KOD_UZANTILARI = Object.freeze(['.mjs', '.js', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.go', '.rs', '.java', '.kt', '.cs', '.c', '.h', '.cc', '.cpp', '.hpp', '.rb', '.php', '.swift', '.sh', '.ps1']);
const SERENA_DUZEN_DESENI = /^mcp__serena__(replace_content|replace_symbol_body|insert_before_symbol|insert_after_symbol|safe_delete_symbol|rename_symbol|replace_in_files)$/;
const SERENA_INCELEME_DESENI = /^mcp__serena__(get_symbols_overview|find_symbol|find_referencing_symbols|find_implementations|find_declaration|get_diagnostics_for_file)$/;
const RIPWIRE_HAZIRLIK_EYLEMLERI = Object.freeze(['kod_ara', 'etki', 'test_sec']);
const FASTSH_YAZMA_DESENLERI = Object.freeze([
  /(?:^|[\s;|&])(?:>>?|tee(?:\s+-a)?)\s*(?:"([^"]+)"|'([^']+)'|([^\s;|&]+))/g,
  /(?:Set-Content|Add-Content|Out-File)(?:\s+-(?:Path|FilePath)\s+|\s+)(?:"([^"]+)"|'([^']+)'|([^\s;|&]+))/gi,
  /writeFileSync\s*\(\s*["']([^"']+)["']/g
]);

function kapiDurumDosyasi(home, oturum) {
  return path.join(home, '.agents', 'agents-tr', 'kullanim', 'kapilar', oturum + '.json');
}

function kapiDurumOku(yol) {
  try {
    const veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
    return veri !== null && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
  } catch {
    return {};
  }
}

function kapiDurumYaz(yol, veri) {
  try {
    fs.mkdirSync(path.dirname(yol), { recursive: true });
    fs.writeFileSync(yol, JSON.stringify(veri) + '\n', 'utf8');
    return true;
  } catch (e) {
    process.stderr.write('[yerel-araclar] düzen kapısı durumu yazılamadı: ' + (e instanceof Error ? e.message : String(e)) + '\n');
    return false;
  }
}

function fastshYazmaHedefleri(komut, cwd) {
  const hedefler = [];
  for (const desen of FASTSH_YAZMA_DESENLERI) {
    for (const m of String(komut || '').matchAll(desen)) {
      const ham = (m[1] || m[2] || m[3] || '').trim();
      if (!ham || ham.startsWith('-') || ham === '&1' || ham === '&2') continue;
      hedefler.push(path.resolve(cwd || process.cwd(), ham));
    }
  }
  return hedefler;
}

// Düzen kapısı (PreToolUse): mevcut kod dosyasında Serena sembol incelemesi, tüm kod yazmalarında ripwire hazırlık eylemi (`kod_ara`/`etki`/`test_sec`) ister; gerekli çağrı yapılana kadar her denemeyi reddeder.
export function duzenKapisi(girdi, { home = os.homedir(), env = process.env, platform = process.platform, bul } = {}) {
  const veri = girdi !== null && typeof girdi === 'object' && !Array.isArray(girdi) ? girdi : {};
  const arac = typeof veri.tool_name === 'string' ? veri.tool_name : '';
  const oturum = typeof veri.session_id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(veri.session_id) ? veri.session_id : '';
  if (!oturum) return null;
  const durumYolu = kapiDurumDosyasi(home, oturum);
  const durum = kapiDurumOku(durumYolu);
  const isaretle = (alan) => {
    if (durum[alan] !== true) {
      durum[alan] = true;
      kapiDurumYaz(durumYolu, durum);
    }
    return null;
  };
  const giris = veri.tool_input !== null && typeof veri.tool_input === 'object' ? veri.tool_input : {};
  if (arac === 'mcp__yerel-araclar__ripwire') {
    if (typeof giris.eylem === 'string' && RIPWIRE_HAZIRLIK_EYLEMLERI.includes(giris.eylem)) isaretle('ripwire');
    return null;
  }
  const hedefKodDosyalari = [];
  if (arac.startsWith('mcp__serena__')) {
    if (SERENA_INCELEME_DESENI.test(arac)) isaretle('serena');
    if (!SERENA_DUZEN_DESENI.test(arac)) return null;
    const hamYol = typeof giris.relative_path === 'string' ? giris.relative_path : typeof giris.file_path === 'string' ? giris.file_path : typeof giris.path === 'string' ? giris.path : '';
    if (hamYol) hedefKodDosyalari.push(path.resolve(typeof veri.cwd === 'string' ? veri.cwd : process.cwd(), hamYol));
  } else if (arac.startsWith('mcp__fastsh__')) {
    const komutlar = [];
    for (const alan of ['cmd', 'command']) if (typeof giris[alan] === 'string') komutlar.push(giris[alan]);
    for (const alan of ['commands', 'cmds']) {
      if (!Array.isArray(giris[alan])) continue;
      for (const komut of giris[alan]) {
        if (typeof komut === 'string') komutlar.push(komut);
        else if (komut && typeof komut.cmd === 'string') komutlar.push(komut.cmd);
      }
    }
    if (Array.isArray(giris.jobs)) for (const is of giris.jobs) if (is && typeof is.cmd === 'string') komutlar.push(is.cmd);
    const cwd = typeof giris.cwd === 'string' ? giris.cwd : (typeof veri.cwd === 'string' ? veri.cwd : process.cwd());
    for (const komut of komutlar) for (const hedef of fastshYazmaHedefleri(komut, cwd)) hedefKodDosyalari.push(hedef);
  } else if (arac === 'Edit' || arac === 'Write') {
    const hedef = typeof giris.file_path === 'string' ? giris.file_path : (typeof giris.path === 'string' ? giris.path : '');
    if (hedef) hedefKodDosyalari.push(hedef);
  } else {
    return null;
  }
  const uygunHedefler = hedefKodDosyalari.filter((hedef) => hedef && KAPI_KOD_UZANTILARI.includes(path.extname(hedef).toLowerCase()));
  if (!uygunHedefler.length) return null;
  const kokDizin = repoKoku(path.dirname(path.resolve(uygunHedefler[0])));
  if (!kokDizin) return null;
  const mevcutHedefler = uygunHedefler.filter((hedef) => fs.existsSync(hedef));
  const eksikler = [];
  if (mevcutHedefler.length && serenaProjeDurumu(kokDizin).durum === 'yapilandirilmis' && durum.serena !== true) {
    eksikler.push('Serena: proje etkinse `initial_instructions` yeterli; proje etkin değilse ve araç yüzeyinde varsa `activate_project(project=' + kokDizin + ', session=<oturum kimliği>)`; `get_symbols_overview`/`find_symbol` ile incele; sembolik araçları (`replace_symbol_body`, `insert_after_symbol`, `insert_before_symbol`, `safe_delete_symbol`) tercih et, dosya düzeyi için `replace_content` kullan; düzenleme sonrası LF doğrula (`git diff --check`)');
  }
  let ripwireVar = false;
  try {
    const bulFn = bul || ((ad) => aracKomutu(ad, { env, platform }));
    ripwireVar = Boolean(bulFn('ripwire'));
  } catch {
    ripwireVar = false;
  }
  if (ripwireVar && durum.ripwire !== true) {
    const alan = arac.startsWith('mcp__serena__') ? 'Serena düzenlemesi' : (arac.startsWith('mcp__fastsh__') ? 'fastsh yazma komutu' : 'kod düzenlemesi');
    eksikler.push('ripwire: ' + alan + ' öncesi köprü `ripwire` aracıyla `kod_ara`/`etki`/`test_sec` (görev metni; değişiklik sonrası `duzen_kontrol`/`kapi`); şemalar ertelenmişse araç aramayla yükle');
  }
  if (!eksikler.length) return null;
  const metin = 'Kod dosyası düzenlemesinden önce eksik hazırlık: ' + eksikler.join(' | ') + '.';
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: metin,
      additionalContext: metin
    }
  });
}

async function duzenKapisiYaz() {
  let ham = '';
  process.stdin.setEncoding('utf8');
  const baslangic = Date.now();
  for await (const parca of process.stdin) {
    ham += parca;
    if (ham.length > KANCA_GIRDI_SINIRI_BAYT || Date.now() - baslangic > KANCA_DEADLINE_MS) {
      process.stderr.write('[yerel-araclar] düzen kapısı girdisi sınır aştı\n');
      break;
    }
  }
  let girdi = {};
  try {
    girdi = ham.trim() ? JSON.parse(ham.trim()) : {};
  } catch (e) {
    process.stderr.write('[yerel-araclar] düzen kapısı girdisi JSON değil: ' + (e instanceof Error ? e.message : String(e)) + '\n');
  }
  const cikti = duzenKapisi(girdi, { home: os.homedir() });
  if (cikti) process.stdout.write(cikti + '\n');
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
    description: 'Kod keşfi ve kalite kapısı (ripwire). Kod değişikliğine başlamadan doğru dosyaları bul (kod_ara), değişikliğin etkisini gör (etki), test seç (test_sec), commit/PR öncesi test kapısını geç (kapi) ve kalite farkını gör (kalite_kapi; çıkış 2 = engelleyen kalite bulgusu, hata değil), düzenleme sonrası sözleşmeyi denetle (duzen_kontrol), silmeden önce güvenlik kontrolü yap (silme_kontrol), ya da hangi komutun uygun olduğunu sor (oneri).',
    inputSchema: {
      type: 'object',
      properties: {
        eylem: { type: 'string', enum: ['kod_ara', 'etki', 'test_sec', 'kapi', 'duzen_kontrol', 'kalite_kapi', 'silme_kontrol', 'oneri'], description: 'kod_ara/oneri: görev metni; etki/duzen_kontrol/silme_kontrol: sembol; test_sec: dosyalar; kapi: dosyalar (boşsa git diff; git deposu yoksa dosyalar zorunlu); kalite_kapi: taban (boşsa çalışma ağacı/HEAD; git deposu gerektirir, yoksa uygulanamaz döner)' },
        gorev: { type: 'string', description: 'kod_ara ve oneri için görev metni (en çok 2000 karakter)' },
        sembol: { type: 'string', description: 'etki, duzen_kontrol ve silme_kontrol için sembol (Class.method ya da ad)' },
        dosyalar: { type: 'array', items: { type: 'string' }, description: 'test_sec/kapi için değişen dosyalar (en çok 20; 20+ dosyada dosyasız kapi git diff kullanır; dosya kipi git deposu dışında da çalışır)' },
        taban: { type: 'string', description: 'kalite_kapi için karşılaştırma git ref üssü: tek ref (ör. main, origin/main) çalışma ağacı vs o ref (`main..`) olur, aralık (A..B) doğrudan verilir; boşsa çalışma ağacı vs HEAD' },
        dizin: { type: 'string', description: 'depo kökü, mutlak yol; verilmezse çalışma dizini' },
        tam: { type: 'boolean', description: 'kısaltmadan tam çıktı (kanıt gerektiren sayı/liste için)' }
      },
      required: ['eylem'],
      additionalProperties: false
    }
  },
  {
    name: 'trail',
    description: 'Tek Trail-Code köprüsü (sıcak süreç içi grafik + CLI yedek): repo haritası (harita), kod arama (ara), tüm eşleşmeler (hepsi), dosya API yüzeyi (sembol), çağrı zinciri (cagri), aktif öğrenme okuma/arama (oku), commit öncesi öğrenme denetimi (kontrol) ve learning yazma (not; `touches`/`replaces`).',
    inputSchema: {
      type: 'object',
      properties: {
        eylem: { type: 'string', enum: ['kontrol', 'not', 'oku', 'harita', 'ara', 'hepsi', 'sembol', 'cagri'], description: 'harita/ara/hepsi/sembol/cagri: kod grafiği (dizin destekli); oku: aktif öğrenmeler; kontrol: diff denetimi; not: learning yaz. Verilmezse baslik/metin → not.' },
        sorgu: { type: 'string', description: 'oku, ara ve hepsi için arama metni/deseni (en çok 2000 karakter)' },
        sembol: { type: 'string', description: 'cagri için sembol adı' },
        dosya: { type: 'string', description: 'sembol için repo-göreli dosya yolu' },
        yol: { type: 'string', description: 'ara/hepsi/cagri için yol öneki filtresi' },
        yon: { type: 'string', enum: ['in', 'out'], description: 'cagri yönü (varsayılan in)' },
        derinlik: { type: 'string', description: 'cagri derinliği (1-20 ya da "all")' },
        limit: { type: 'integer', description: 'ara için en çok sonuç (1-50)' },
        sabit: { type: 'boolean', description: 'hepsi için regex yerine düz metin eşleşmesi' },
        baslik: { type: 'string', description: 'not için başlık (en çok 200 karakter)' },
        metin: { type: 'string', description: 'not için gövde: Decided / Tried and ruled out / Watch out' },
        kisisel: { type: 'boolean', description: 'not için: ~/.trail içinde tut, depoya yazma' },
        touches: { type: 'string', description: 'not için virgülle ayrılmış dosya ya da file#Symbol bağlantıları (en çok 1000 karakter)' },
        replaces: { type: 'string', description: 'not için devraldığı eski öğrenme dosya adı (.trail/learnings/*.md)' },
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
      const metin = ad === 'yerel_durum' ? JSON.stringify(sonuc, null, 2) : 'arac: ' + sonuc.arac + '\neylem: ' + sonuc.eylem + '\nkod: ' + sonuc.kod + (sonuc.durum ? '\ndurum: ' + sonuc.durum : '') + '\n---\n' + sonuc.cikti;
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

// SessionStart kancası: olay stdin'den okunur (boru açık kalmasın), talimat additionalContext olarak döner; bozuk girdi kancayı düşürmez, varsayılan olay kullanılır; talimat dosyası yoksa sıfır olmayan çıkış.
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
  const cikti = kancaCiktisi(girdi, { home: os.homedir() });
  const sonuc = cikti.platform === 'antigravity'
    ? { injectSteps: [{ systemMessage: { systemMessage: cikti.additionalContext } }] }
    : { hookSpecificOutput: { hookEventName: cikti.hookEventName, additionalContext: cikti.additionalContext } };
  process.stdout.write(JSON.stringify(sonuc) + '\n');
}

function ana() {
  if (process.argv.includes('--kendini-dene')) {
    kendiniDene();
    return;
  }
  if (process.argv.includes('--talimat')) {
    talimatYaz().catch((e) => {
      process.stderr.write('[yerel-araclar] ' + (e instanceof Error ? e.message : String(e)) + '\n');
      process.exitCode = 1;
    });
    return;
  }
  if (process.argv.includes('--duzen-kapisi')) {
    duzenKapisiYaz().catch((e) => {
      process.stderr.write('[yerel-araclar] düzen kapısı hatası: ' + (e instanceof Error ? e.message : String(e)) + '\n');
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
