#!/usr/bin/env node
// Proje bazlı Obsidian hafıza kancası: ZCode (SessionStart, UserPromptSubmit) ve Antigravity (SessionStart, PreInvocation) için bağlam enjekte eder.
// Yalnız kasandaki hafiza/ sayfaları ile aktif proje KONU.md dosyasını okur; kayitlar/ ve raw/ okunmaz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const MAKS_BAGLAM_BAYT = 24000;
const KURAL_NOTU = [
  'Bu içerik bağlayıcıdır (kaynak: .agents/obsidian/kanca.mjs).',
  '- Kalıcı kararları 01_calisma/<proje>/KONU.md dosyasına tarihli satır olarak yaz; günlük işi gunluk/YYYY/MM/YYYY-MM-DD.md dosyasına ekle; kalıcı tercih hafiza/PROFIL.md dosyasına işlenir; aynı bilgiyi çoğaltma.',
  '- Kasa yazımı: `obsidian vault=obsidian-sp create|append` ya da doğrudan dosya; push yalnız kullanıcı açıkça isterse kasanın `araclar/kasa-push.ps1` betiğiyle yapılır.',
  '- Seslendirme/TTS metninde SP okunuşu tek kelime `Sepe`; ekran metni `SP GROUP` kalır (hafiza/MEDYA-VE-MARKA.md §1).',
  '- kayitlar/ ve raw/ kanca tarafından okunmaz; sırlar çıktıya, loga veya repoya yazılmaz.'
].join('\n');

function argDeger(ad) {
  const i = process.argv.indexOf(ad);
  return i >= 0 ? process.argv[i + 1] || '' : '';
}

function platformBul(olay) {
  const acik = argDeger('--platform');
  if (acik === 'zcode' || acik === 'antigravity') return acik;
  if (olay && (olay.hookEventName || olay.workspacePaths || olay.invocationNum !== undefined)) return 'antigravity';
  return 'zcode';
}

function projeKoku() {
  const buDizin = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(buDizin, '..', '..');
}

function metinOku(yol) {
  try {
    return fs.existsSync(yol) ? fs.readFileSync(yol, 'utf8').replace(/\r\n/g, '\n').trim() : '';
  } catch {
    return '';
  }
}

function ayarOku(proje) {
  try {
    const yol = path.join(proje, '.agents', 'obsidian', 'ayar.json');
    if (!fs.existsSync(yol)) return {};
    const veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
    return veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
  } catch {
    return {};
  }
}

function kasaBul(proje, ayar) {
  const adaylar = [];
  if (process.env.OBSIDIAN_SP_KASA) adaylar.push(process.env.OBSIDIAN_SP_KASA);
  if (ayar.kasa) adaylar.push(String(ayar.kasa));
  const ev = os.homedir();
  adaylar.push(path.join(ev, '01-github', 'obsidian-sp'));
  adaylar.push(path.join(ev, 'obsidian-sp'));
  if (process.platform === 'win32') adaylar.push('C:\\01-github\\obsidian-sp');
  for (const aday of adaylar) {
    try {
      const tam = path.isAbsolute(aday) ? aday : path.resolve(proje, aday);
      if (fs.existsSync(path.join(tam, 'hafiza', 'INDEKS.md'))) return tam;
    } catch { /* aday yol geçersizse sonraki denenir */ }
  }
  return '';
}

function projeAdi(proje, ayar) {
  return ayar.proje ? String(ayar.proje) : path.basename(proje);
}

function bolumAl(metin, baslikDeseni) {
  if (!metin) return '';
  const satirlar = metin.split('\n');
  const bas = satirlar.findIndex((satir) => baslikDeseni.test(satir));
  if (bas < 0) return '';
  let son = satirlar.length;
  for (let i = bas + 1; i < satirlar.length; i++) {
    if (/^##\s+/.test(satirlar[i])) { son = i; break; }
  }
  return satirlar.slice(bas, son).join('\n').trim();
}

function kirp(metin) {
  if (Buffer.byteLength(metin, 'utf8') <= MAKS_BAGLAM_BAYT) return metin;
  let kesik = metin.slice(0, MAKS_BAGLAM_BAYT);
  while (Buffer.byteLength(kesik, 'utf8') > MAKS_BAGLAM_BAYT) kesik = kesik.slice(0, Math.floor(kesik.length * 0.9));
  return kesik + '\n\n[Obsidian hafızası: bağlam boyut sınırı nedeniyle kısaltıldı]';
}

function oturumBaglami(proje) {
  const ayar = ayarOku(proje);
  const kasa = kasaBul(proje, ayar);
  if (!kasa) {
    return '[Obsidian hafızası] Kasa bulunamadı. `.agents/obsidian/ayar.json` içine `{"kasa":"<yol>"}` yaz ya da `OBSIDIAN_SP_KASA` ortam değişkenini ayarla; ayrıntı 03-obsidian README.';
  }
  const ad = projeAdi(proje, ayar);
  const parcalar = ['# Obsidian ajan hafızası (agents-tr 03-obsidian)', 'Kasa: ' + kasa, 'Aktif proje: ' + ad, '', KURAL_NOTU];
  for (const [baslik, yol] of [
    ['hafiza/INDEKS.md', path.join(kasa, 'hafiza', 'INDEKS.md')],
    ['hafiza/PROFIL.md', path.join(kasa, 'hafiza', 'PROFIL.md')],
    ['hafiza/BECERI-DISIPLINI.md', path.join(kasa, 'hafiza', 'BECERI-DISIPLINI.md')]
  ]) {
    const icerik = metinOku(yol);
    if (icerik) parcalar.push('', '## ' + baslik, icerik);
  }
  const konu = metinOku(path.join(kasa, '01_calisma', ad, 'KONU.md'));
  if (konu) parcalar.push('', '## 01_calisma/' + ad + '/KONU.md', konu);
  else parcalar.push('', '## Aktif proje kaydı', '01_calisma/' + ad + '/KONU.md bulunamadı; teklif/video işiyse ilk kararı bu dosyaya yaz.');
  return kirp(parcalar.join('\n'));
}

function istemBaglami(proje, istem) {
  const ayar = ayarOku(proje);
  const kasa = kasaBul(proje, ayar);
  const ad = projeAdi(proje, ayar);
  const parcalar = [
    '[Obsidian hafızası] Kasa bağlı' + (kasa ? ' (' + kasa + ')' : ' değil') + '; proje: ' + ad + '.',
    '- SP okunuşu (ses/TTS): tek kelime `Sepe`; ekran metni `SP GROUP`.',
    '- Tamamlanan adımın kararını 01_calisma/' + ad + '/KONU.md ve gunluk/YYYY/MM/YYYY-MM-DD.md dosyasına yaz.'
  ];
  if (!kasa) return parcalar.join('\n');
  if (/video|seslend|ses\b|tts|narration|sunum|slayt|ppt|pptx|pdf|görsel|medya|marka|logo|reklam/i.test(istem)) {
    const medya = metinOku(path.join(kasa, 'hafiza', 'MEDYA-VE-MARKA.md'));
    const s1 = bolumAl(medya, /^##\s+1\./);
    const s2 = bolumAl(medya, /^##\s+2\./);
    if (s1 || s2) parcalar.push('', '## MEDYA-VE-MARKA (ilgili bölümler)', [s1, s2].filter(Boolean).join('\n\n'));
  }
  if (/teklif|fiyat|rfq|müşteri|teminat|şartname|sözleşme/i.test(istem)) {
    const disiplin = metinOku(path.join(kasa, 'hafiza', 'BECERI-DISIPLINI.md'));
    const s3 = bolumAl(disiplin, /^##\s+3\./);
    if (s3) parcalar.push('', '## BECERI-DISIPLINI §3 (teklif akışı)', s3);
  }
  return kirp(parcalar.join('\n'));
}

function ayniIstekMi(proje, olay, platform) {
  if (platform !== 'antigravity') return false;
  const cid = String(olay.conversationId || '');
  if (!cid) return false;
  const anahtar = createHash('sha256').update(String(proje) + '|' + cid).digest('hex').slice(0, 16);
  const yol = path.join(os.tmpdir(), 'agents-tr-obsidian-' + anahtar + '.json');
  const ozet = createHash('sha256').update(String(olay.lastUserInput || olay.prompt || '')).digest('hex');
  try {
    if (fs.existsSync(yol)) {
      const eski = JSON.parse(fs.readFileSync(yol, 'utf8'));
      if (eski && eski.ozet === ozet) return true;
    }
    fs.writeFileSync(yol, JSON.stringify({ ozet }), 'utf8');
  } catch { /* durum yazılamazsa bağlam yine enjekte edilir */ }
  return false;
}

function ciktiYaz(platform, olayAdi, metin) {
  if (platform === 'antigravity') {
    process.stdout.write(JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: metin } }] }) + '\n');
  } else {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: olayAdi, additionalContext: metin } }) + '\n');
  }
}

async function main() {
  let ham = '';
  for await (const parca of process.stdin) {
    ham += parca;
    if (ham.length > 1024 * 1024) break;
  }
  let olay = {};
  try { olay = ham.trim() ? JSON.parse(ham) : {}; } catch { olay = {}; }
  const proje = projeKoku();
  const platform = platformBul(olay);
  const olayAdi = String(olay.hook_event_name || olay.hookEventName || 'SessionStart');
  if (olayAdi === 'SessionStart') {
    ciktiYaz(platform, olayAdi, oturumBaglami(proje));
    return;
  }
  if (olayAdi === 'UserPromptSubmit' || olayAdi === 'PreInvocation') {
    if (ayniIstekMi(proje, olay, platform)) {
      if (platform === 'antigravity') process.stdout.write('{}\n');
      return;
    }
    const istem = String(olay.prompt || olay.lastUserInput || '');
    ciktiYaz(platform, olayAdi, istemBaglami(proje, istem));
  }
}

main().catch((e) => {
  if (process.env.OBSIDIAN_KANCA_DEBUG) process.stderr.write(String((e && e.stack) || e) + '\n');
  process.exit(0);
});
